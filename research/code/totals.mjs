// E05: derive numbers in code, not in model text. No I/O or dependencies.
const MAX_ROWS = 100;
const MAX_TOTAL = 1_000_000;
const MAX_CHARS = 4096;
// Match only decimal integer tokens, so JSON.parse cannot round e.g. 1.0000000000000000001 into 1.
const w = "[ \\t\\r\\n]*";
const token = "(?:0|[1-9][0-9]{0,6})";
const tuple = "\\[" + w + token + w + "," + w + "(?:true|false)" + w + "\\]";
const canonical = new RegExp("^" + w + "\\[" + w + "(?:" + tuple +
  "(?:" + w + "," + w + tuple + ")*)?" + w + "\\]" + w + "(?![\\s\\S])");
const reject = reason => Object.freeze({ ok: false, reason });

export function trustedTotals(source) {
  if (typeof source !== "string" || source.length > MAX_CHARS) return reject("input-bound");
  let rows;
  try { rows = JSON.parse(source); }
  catch { return reject("invalid-json"); }
  if (!Array.isArray(rows) || rows.length > MAX_ROWS) return reject("row-bound");
  let total = 0, count = 0;
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 2) return reject("row-shape");
    const [value, available] = row;
    if (!Number.isSafeInteger(value) || value < 0 || value > MAX_TOTAL ||
        Object.is(value, -0) || typeof available !== "boolean") return reject("row-value");
    if (available) {
      total += value;
      count += 1;
      if (total > MAX_TOTAL) return reject("sum-bound");
    }
  }
  if (!canonical.test(source)) return reject("number-notation");
  return Object.freeze({ ok: true, total, count });
}
