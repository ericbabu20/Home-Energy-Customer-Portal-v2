/* Home Energy: account statement data layer for the Bills and payments page.
   Loads the statement and adapts each API row to the shapes initBills() already uses.
   Privacy: a row's `reference` can hold customer emails and postcodes. It is never copied into
   screen text or downloads, except an all-digit invoice number on an Invoice row. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./bills-insights.js"));
  else root.HEBillsData = factory(root.HEBillsInsights);
})(typeof self !== "undefined" ? self : this, function (insights) {
  "use strict";

  // TODO: point this at the account statement endpoint once it is available to the frontend.
  const STATEMENT_URL = "data/statement-sample.json";
  const PLACEHOLDER = "[Wording to be confirmed]";
  const KNOWN_TYPES = ["Invoice", "Card", "Direct debit", "Warm Home Discount"];
  const METHOD_WORD = { Card: "Card", "Direct debit": "Direct Debit" };
  const { pence, formatMoney } = insights;

  // Rows with no agreed wording yet. They show PLACEHOLDER until content design signs off the copy.
  const UNMAPPED_ROWS = [
    { id: "bill-credit", label: "Invoice with a credit value (bill credit)", test: (row) => row.type === "Invoice" && pence(row.creditValue) > 0 },
    { id: "card-reversal", label: "Card row with a debit value (reversal or refund)", test: (row) => row.type === "Card" && pence(row.debitValue) > 0 },
    { id: "dd-returned", label: "Direct debit returned", test: (row) => row.type === "Direct debit" && row.reference === "DD Returned" },
    { id: "warm-home-discount", label: "Warm Home Discount", test: (row) => row.type === "Warm Home Discount" },
    { id: "unknown-type", label: "Unknown type", test: (row) => !KNOWN_TYPES.includes(row.type) },
    { id: "other", label: "Any other row that doesn't fit the existing wording", test: () => true },
  ];

  async function getStatement() {
    const response = await fetch(STATEMENT_URL, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Statement request failed with status ${response.status}`);
    const body = await response.json();
    if (body.statusCode !== 200 || !Array.isArray(body.data)) throw new Error("Statement response was not in the expected format");
    return body.data;
  }

  function ordinalDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    const suffix = d % 10 === 1 && d !== 11 ? "st" : d % 10 === 2 && d !== 12 ? "nd" : d % 10 === 3 && d !== 13 ? "rd" : "th";
    return `${d}${suffix} ${date.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}`;
  }

  const plain = (value) => Math.abs(value).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const isInvoiceNumber = (row) => row.type === "Invoice" && /^\d+$/.test(String(row.reference || ""));

  function describe(row) {
    const credit = pence(row.creditValue);
    const debit = pence(row.debitValue);
    if (row.type === "Invoice" && debit > 0 && credit === 0) return `We billed you ${formatMoney(row.debitValue)}`;
    if (METHOD_WORD[row.type] && credit > 0 && debit === 0) return `${METHOD_WORD[row.type]} payment of ${formatMoney(row.creditValue)} received`;
    return null;
  }

  function unmappedReason(row) {
    return describe(row) === null ? UNMAPPED_ROWS.find((rule) => rule.test(row)) : null;
  }

  function toTransaction(row) {
    const date = row.date.slice(0, 10);
    const text = describe(row);
    const balance = pence(row.balance);
    const tx = {
      date,
      label: ordinalDate(date),
      kind: row.type === "Invoice" ? "bill" : "payment",
      text: text === null ? PLACEHOLDER : text,
      amount: plain(balance / 100),
      dir: balance > 0 ? "DR" : "CR",
    };
    if (isInvoiceNumber(row)) tx.inv = row.reference;
    if (text === null) {
      tx.unmapped = unmappedReason(row).id;
      if (!KNOWN_TYPES.includes(row.type)) console.warn(`Unknown statement row type "${row.type}" shown as ${PLACEHOLDER}`);
    }
    if (row.type === "Warm Home Discount") tx.chip = "whd";
    return tx;
  }

  function toTransactions(rows) {
    const groups = insights.findDuplicatePayments(rows);
    const groupOf = new Map();
    groups.forEach((group) => group.rows.forEach((index) => groupOf.set(index, group)));
    const out = [];
    rows.forEach((row, index) => {
      const group = groupOf.get(index);
      if (!group) {
        out.push(toTransaction(row));
        return;
      }
      if (index !== group.rows[0]) return;
      const latest = group.rows.reduce((a, b) => (Date.parse(rows[b].date) > Date.parse(rows[a].date) ? b : a));
      const summary = toTransaction(rows[latest]);
      delete summary.unmapped;
      out.push({
        ...summary,
        kind: "payment",
        text: `Duplicate payment of ${formatMoney(group.amount)} refunded`,
        group: group.rows.map((k) => toTransaction(rows[k])),
      });
    });
    return out;
  }

  function toBill(row) {
    const date = row.date.slice(0, 10);
    const total = pence(row.debitValue) - pence(row.creditValue);
    // TODO: the statement API has no electricity and gas split. Fill elec and gas when the backend sends them.
    return { date, label: ordinalDate(date), inv: isInvoiceNumber(row) ? row.reference : "", total: `${total < 0 ? "-" : ""}${plain(total / 100)}`, elec: null, gas: null };
  }

  function toBills(rows) {
    return rows.filter((row) => row.type === "Invoice").map(toBill);
  }

  function newestRow(rows) {
    return rows.reduce((best, row) => (best === null || Date.parse(row.date) > Date.parse(best.date) ? row : best), null);
  }

  function paymentSummary(rows) {
    const newest = newestRow(rows);
    const lastPayment = newestRow(rows.filter((row) => METHOD_WORD[row.type] && pence(row.creditValue) > 0));
    return {
      balance: newest ? newest.balance : 0,
      lastPayment: lastPayment ? { date: lastPayment.date.slice(0, 10), label: ordinalDate(lastPayment.date.slice(0, 10)), amount: lastPayment.creditValue } : null,
    };
  }

  function findUnmapped(rows) {
    return rows.map((row) => ({ row, rule: unmappedReason(row) })).filter((item) => item.rule);
  }

  return { STATEMENT_URL, PLACEHOLDER, UNMAPPED_ROWS, getStatement, ordinalDate, toTransaction, toTransactions, toBills, paymentSummary, findUnmapped };
});
