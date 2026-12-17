/* Home Energy: bill insight rules for the Bills and payments page.
   Pure functions over account statement rows, with no access to the page, so they run in Node tests. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.HEBillsInsights = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const DAY = 86400000;
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const WINTER_MONTHS = [11, 12, 1, 2, 3];
  const PAYMENT_TYPES = ["Card", "Direct debit"];
  const LOW_BILL_PENCE = 500;
  const SAME_AS_LAST_YEAR_PENCE = 500;

  // Money is handled in whole pence so totals never drift.
  const pence = (value) => Math.round(Number(value || 0) * 100);
  const pounds = (p) => p / 100;
  const sum = (list) => list.reduce((total, n) => total + n, 0);
  const dayOf = (row) => row.date.slice(0, 10);
  const monthOf = (iso) => iso.slice(0, 7);
  const time = (row) => Date.parse(row.date);
  const isInvoice = (row) => row.type === "Invoice";
  const billPence = (row) => pence(row.debitValue) - pence(row.creditValue);

  function shiftMonth(key, delta) {
    const [y, m] = key.split("-").map(Number);
    const total = y * 12 + (m - 1) + delta;
    return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
  }

  function monthName(key) {
    const [y, m] = key.split("-").map(Number);
    return `${MONTHS[m - 1]} ${y}`;
  }

  function formatMoney(value) {
    return `£${Math.abs(value).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function bills(rows) {
    return rows
      .filter(isInvoice)
      .map((row) => ({ day: dayOf(row), month: monthOf(dayOf(row)), pence: billPence(row) }))
      .sort((a, b) => a.day.localeCompare(b.day));
  }

  function billsByMonth(rows) {
    const byMonth = new Map();
    bills(rows).forEach((bill) => byMonth.set(bill.month, (byMonth.get(bill.month) || 0) + bill.pence));
    return byMonth;
  }

  // The newest bill's month anchors every "last 12 months" window.
  function latestBillMonth(rows) {
    const list = bills(rows);
    return list.length ? list[list.length - 1].month : null;
  }

  function monthWindow(endMonth, count) {
    return Array.from({ length: count }, (_, i) => shiftMonth(endMonth, i - count + 1));
  }

  function yearOnYear(rows) {
    const end = latestBillMonth(rows);
    if (!end) return null;
    const byMonth = billsByMonth(rows);
    const months = monthWindow(end, 12).filter((m) => byMonth.has(m) && byMonth.has(shiftMonth(m, -12)));
    if (months.length < 3) return null;
    const thisYear = sum(months.map((m) => byMonth.get(m)));
    const lastYear = sum(months.map((m) => byMonth.get(shiftMonth(m, -12))));
    const difference = thisYear - lastYear;
    return {
      months,
      firstMonth: months[0],
      lastMonth: months[months.length - 1],
      thisYear: pounds(thisYear),
      lastYear: pounds(lastYear),
      difference: pounds(difference),
      percent: lastYear > 0 ? Math.round((difference / lastYear) * 1000) / 10 : null,
      direction: Math.abs(difference) <= SAME_AS_LAST_YEAR_PENCE ? "same" : difference > 0 ? "more" : "less",
    };
  }

  function yearOnYearText(result) {
    const span = `Your bills from ${monthName(result.firstMonth)} to ${monthName(result.lastMonth)} were`;
    if (result.direction === "same") return { sentence: `${span} about the same as the same months last year.`, detail: "" };
    const detail = result.percent === null ? "" : `That's ${Math.abs(result.percent)}% ${result.direction}.`;
    return { sentence: `${span} ${formatMoney(result.difference)} ${result.direction} than the same months last year.`, detail };
  }

  function lastTwelveMonths(rows) {
    const end = latestBillMonth(rows);
    if (!end) return null;
    const months = monthWindow(end, 12);
    const inWindow = new Set(months);
    const within = rows.filter((row) => inWindow.has(monthOf(dayOf(row))));
    const billRows = within.filter(isInvoice);
    const billed = sum(billRows.map(billPence));
    const paid =
      sum(within.filter((row) => PAYMENT_TYPES.includes(row.type)).map((row) => pence(row.creditValue))) -
      sum(within.filter((row) => row.type === "Card").map((row) => pence(row.debitValue)));
    const credits =
      sum(within.filter((row) => row.type === "Warm Home Discount").map((row) => pence(row.creditValue))) +
      sum(billRows.map((row) => pence(row.creditValue)));
    const billMonths = new Set(billRows.map((row) => monthOf(dayOf(row)))).size;
    return {
      firstMonth: months[0],
      lastMonth: end,
      billed: pounds(billed),
      paid: pounds(paid),
      credits: pounds(credits),
      billMonths,
      averageBill: billMonths ? pounds(Math.round(billed / billMonths)) : 0,
    };
  }

  function higherBill(rows) {
    const list = bills(rows);
    if (list.length < 4) return null;
    const newest = list[list.length - 1];
    const average = sum(list.slice(-4, -1).map((bill) => bill.pence)) / 3;
    const isHigher = average > 0 ? newest.pence > average * 1.4 : newest.pence > 0;
    if (!isHigher) return null;
    const reasons = [];
    if (WINTER_MONTHS.includes(Number(newest.month.slice(5)))) reasons.push("Bills are usually higher in winter.");
    if (list[list.length - 2].pence <= LOW_BILL_PENCE) reasons.push("Your previous bill was very low, so this bill may include energy from that period.");
    if (!reasons.length) return null;
    return { amount: pounds(newest.pence), date: newest.day, average: pounds(Math.round(average)), reasons };
  }

  function meterNudge(rows) {
    const end = latestBillMonth(rows);
    if (!end) return null;
    const list = bills(rows);
    const recent = new Set(monthWindow(end, 3));
    const averagePence = pence(lastTwelveMonths(rows).averageBill);
    const triggered = list.some((bill, i) => recent.has(bill.month) && bill.pence <= LOW_BILL_PENCE && list[i + 1] && list[i + 1].pence > averagePence);
    return triggered ? { href: "readings.html" } : null;
  }

  function winterHeadsUp(rows, today) {
    const now = today || new Date();
    const month = now.getMonth() + 1;
    if (month > 3 && month < 10) return null;
    const startYear = month >= 10 ? now.getFullYear() - 1 : now.getFullYear() - 2;
    const months = [`${startYear}-11`, `${startYear}-12`, `${startYear + 1}-01`, `${startYear + 1}-02`, `${startYear + 1}-03`];
    const byMonth = billsByMonth(rows);
    const found = months.filter((m) => byMonth.has(m));
    if (!found.length) return null;
    return { months: found, average: pounds(Math.round(sum(found.map((m) => byMonth.get(m))) / found.length)) };
  }

  // Two equal payments within 10 minutes, then a card reversal of the same amount within 30 days.
  // Returns row indexes in the order they arrive (newest first).
  function findDuplicatePayments(rows) {
    const used = new Set();
    const groups = [];
    const payments = rows
      .map((row, index) => ({ row, index }))
      .filter(({ row }) => PAYMENT_TYPES.includes(row.type) && pence(row.creditValue) > 0);
    payments.forEach((a) => {
      payments.forEach((b) => {
        if (a.index >= b.index || used.has(a.index) || used.has(b.index)) return;
        const amount = pence(a.row.creditValue);
        if (amount !== pence(b.row.creditValue) || Math.abs(time(a.row) - time(b.row)) > 10 * 60000) return;
        const paidAt = Math.max(time(a.row), time(b.row));
        const reversal = rows.findIndex(
          (row, k) => !used.has(k) && row.type === "Card" && pence(row.debitValue) === amount && time(row) >= paidAt && time(row) - paidAt <= 30 * DAY
        );
        if (reversal < 0) return;
        [a.index, b.index, reversal].forEach((k) => used.add(k));
        groups.push({ amount: pounds(amount), payments: [a.index, b.index], reversal, rows: [a.index, b.index, reversal].sort((x, y) => x - y) });
      });
    });
    return groups;
  }

  return {
    pence,
    formatMoney,
    monthName,
    shiftMonth,
    bills,
    yearOnYear,
    yearOnYearText,
    lastTwelveMonths,
    higherBill,
    meterNudge,
    winterHeadsUp,
    findDuplicatePayments,
  };
});
