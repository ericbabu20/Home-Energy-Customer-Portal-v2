// Run with: node --test tests/bills-insights.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const insights = require("../js/bills-insights.js");
const data = require("../js/bills-data.js");

const rows = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/statement-sample.json"), "utf8")).data;
const upTo = (iso) => rows.filter((row) => row.date.slice(0, 10) <= iso);
const row = (fields) => ({ type: "Card", date: "2026-01-01T10:00:00", reference: "secret@example.com", creditValue: 0, debitValue: 0, balance: 0, allocatedReference: null, ...fields });

test("an Invoice with a debit is a bill", () => {
  const tx = data.toTransaction(row({ type: "Invoice", reference: "11805771", debitValue: 92.11, balance: 92.11, date: "2026-08-06T00:00:00" }));
  assert.deepEqual(tx, { date: "2026-08-06", label: "6th August 2026", kind: "bill", text: "We billed you £92.11", amount: "92.11", dir: "DR", inv: "11805771" });
});

test("a Card credit is a card payment", () => {
  const tx = data.toTransaction(row({ creditValue: 1234.5, balance: 0 }));
  assert.equal(tx.kind, "payment");
  assert.equal(tx.text, "Card payment of £1,234.50 received");
  assert.equal(tx.amount, "0.00");
  assert.equal(tx.dir, "CR");
});

test("a Direct debit credit uses the existing Direct Debit wording", () => {
  const tx = data.toTransaction(row({ type: "Direct debit", reference: "TEST0000001", creditValue: 95.84, balance: -95.84 }));
  assert.equal(tx.text, "Direct Debit payment of £95.84 received");
  assert.equal(tx.amount, "95.84");
  assert.equal(tx.dir, "CR");
});

const unmapped = [
  ["bill-credit", { type: "Invoice", reference: "10238476", creditValue: 3.08, balance: -3.08 }, "bill"],
  ["card-reversal", { type: "Card", debitValue: 109.6 }, "payment"],
  ["dd-returned", { type: "Direct debit", reference: "DD Returned", debitValue: 95.84 }, "payment"],
  ["warm-home-discount", { type: "Warm Home Discount", reference: "Warm Home Discount", creditValue: 150, balance: -150 }, "payment"],
  ["unknown-type", { type: "Goodwill", creditValue: 20 }, "payment"],
];

unmapped.forEach(([id, fields, kind]) => {
  test(`a ${id} row shows the placeholder and is listed as unmapped`, (t) => {
    t.mock.method(console, "warn", () => {});
    const tx = data.toTransaction(row(fields));
    assert.equal(tx.text, data.PLACEHOLDER);
    assert.equal(tx.unmapped, id);
    assert.equal(tx.kind, kind);
  });
});

test("an unknown type logs a console warning", (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  data.toTransaction(row({ type: "Goodwill", creditValue: 20 }));
  assert.equal(warn.mock.callCount(), 1);
});

test("the reference never reaches screen text, except an invoice number", () => {
  const all = data.toTransactions(rows);
  const flat = all.flatMap((tx) => [tx, ...(tx.group || [])]);
  const references = rows.filter((r) => !/^\d+$/.test(r.reference)).map((r) => r.reference);
  flat.forEach((tx) => references.forEach((ref) => assert.ok(!tx.text.includes(ref), `"${ref}" leaked into "${tx.text}"`)));
  data.toBills(rows).forEach((bill) => assert.match(bill.inv, /^\d*$/));
});

test("balance: positive is DR, negative is CR, zero is CR with £0.00", () => {
  assert.deepEqual([data.toTransaction(row({ creditValue: 1, balance: 12.5 }))].map((t) => [t.amount, t.dir])[0], ["12.50", "DR"]);
  assert.deepEqual([data.toTransaction(row({ creditValue: 1, balance: -300 }))].map((t) => [t.amount, t.dir])[0], ["300.00", "CR"]);
  assert.deepEqual([data.toTransaction(row({ creditValue: 1, balance: 0 }))].map((t) => [t.amount, t.dir])[0], ["0.00", "CR"]);
});

test("bills come from Invoice rows with no fuel split", () => {
  const list = data.toBills(rows);
  assert.equal(list.length, rows.filter((r) => r.type === "Invoice").length);
  assert.deepEqual(list[0], { date: "2026-08-06", label: "6th August 2026", inv: "11805771", total: "92.11", elec: null, gas: null });
  assert.equal(list.find((b) => b.inv === "10238476").total, "-3.08");
});

test("year on year: March to August 2026 is £151.95 more than March to August 2025", () => {
  const result = insights.yearOnYear(rows);
  assert.equal(result.months.length, 6);
  assert.deepEqual(result.months, ["2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08"]);
  assert.equal(result.difference, 151.95);
  assert.equal(result.direction, "more");
  assert.equal(
    insights.yearOnYearText(result).sentence,
    "Your bills from March 2026 to August 2026 were £151.95 more than the same months last year."
  );
});

test("year on year is hidden when fewer than 3 months match", () => {
  const result = insights.yearOnYear(upTo("2026-04-30"));
  assert.equal(result, null);
});

test("last 12 months: £1,770.98 billed from September 2025 to August 2026", () => {
  const result = insights.lastTwelveMonths(rows);
  assert.equal(result.firstMonth, "2025-09");
  assert.equal(result.lastMonth, "2026-08");
  assert.equal(result.billed, 1770.98);
  assert.equal(result.paid, 1620.98);
  assert.equal(result.credits, 153.08);
  assert.equal(result.averageBill, 147.58);
});

test("duplicate payments: the 8 October 2025 pair and the 20 October reversal are grouped", () => {
  const groups = insights.findDuplicatePayments(rows);
  assert.equal(groups.length, 1);
  const [group] = groups;
  assert.equal(group.amount, 109.6);
  assert.deepEqual(group.payments.map((i) => rows[i].date).sort(), ["2025-10-08T09:03:00", "2025-10-08T09:05:00"]);
  assert.equal(rows[group.reversal].date, "2025-10-20T00:00:00");
  const grouped = data.toTransactions(rows).find((tx) => tx.group);
  assert.equal(grouped.text, "Duplicate payment of £109.60 refunded");
  assert.equal(grouped.group.length, 3);
  assert.equal(data.toTransactions(rows).length, rows.length - 2);
});

test("meter reading nudge: the December 2025 credit bill of -£3.08 triggers it", () => {
  const recent = upTo("2026-02-28");
  assert.equal(recent.find((r) => r.reference === "10238476").creditValue, 3.08);
  assert.deepEqual(insights.meterNudge(recent), { href: "readings.html" });
});

test("meter reading nudge is hidden when the last 3 months have no low bill", () => {
  assert.equal(insights.meterNudge(rows), null);
});

test("higher bill explainer: January 2026 after the December credit", () => {
  const result = insights.higherBill(upTo("2026-01-31"));
  assert.equal(result.amount, 297.34);
  assert.deepEqual(result.reasons, [
    "Bills are usually higher in winter.",
    "Your previous bill was very low, so this bill may include energy from that period.",
  ]);
  assert.equal(insights.higherBill(rows), null);
});

test("winter heads-up: shown in December with last winter's average, hidden in summer", () => {
  assert.deepEqual(insights.winterHeadsUp(rows, new Date(2026, 11, 3)), {
    months: ["2025-11", "2025-12", "2026-01", "2026-02", "2026-03"],
    average: 188.84,
  });
  assert.equal(insights.winterHeadsUp(rows, new Date(2026, 6, 1)), null);
});

test("payment summary: balance from the newest row, last payment from the newest card or Direct Debit credit", () => {
  assert.deepEqual(data.paymentSummary(rows), {
    balance: 0,
    lastPayment: { date: "2026-08-09", label: "9th August 2026", amount: 92.11 },
  });
});
