// CSV helpers for LotWise.
//
// Two responsibilities:
//   1. escapeText(value)  - for USER-CONTROLLED text cells: applies CSV
//      quoting/escaping AND a spreadsheet formula-injection guard.
//   2. csvCell(value)     - for numeric/date cells: CSV quoting only,
//      because a validated number starting with "-" must stay a number.
//
// We deliberately do NOT write to disk. The route builds a string and
// streams it as the HTTP response.

// Characters that turn a spreadsheet cell into a formula. OWASP-recommended.
const FORMULA_TRIGGER = /^[=+\-@\t\r]/;

// Characters that require CSV quoting per RFC 4180.
const NEEDS_QUOTE = /[",\r\n]/;

function applyFormulaGuard(str) {
  return FORMULA_TRIGGER.test(str) ? `'${str}` : str;
}

function applyCsvQuoting(str) {
  if (!NEEDS_QUOTE.test(str)) return str;
  return `"${str.replace(/"/g, '""')}"`;
}

// Use for user-controllable text: property_code, block, owner_name,
// description, created_by_name, updated_by_name, etc.
function escapeText(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  return applyCsvQuoting(applyFormulaGuard(str));
}

// Use for numbers, enums (status/type), and dates. Still quoted if the
// value contains a comma (it won't for validated numbers, but the guard
// keeps the function total). No formula guard: "-123" must remain -123.
function csvCell(value) {
  if (value === null || value === undefined) return '';
  return applyCsvQuoting(String(value));
}

// MySQL returns DATETIME/TIMESTAMP columns as JS Date objects. Format them
// as "YYYY-MM-DD HH:MM:SS" in the server's local time so Excel recognises
// the values as datetime cells (ISO format), not as text.
function formatDateTime(value) {
  if (value === null || value === undefined) return '';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  );
}

module.exports = { escapeText, csvCell, formatDateTime };