import assert from "node:assert/strict";
import { trustedTotals } from "./totals.mjs";

const yes = (source, total, count) => assert.deepEqual(trustedTotals(source), { ok: true, total, count });
const no = (source, reason) => assert.deepEqual(trustedTotals(source), { ok: false, reason });
const valid = [
  ["[]", 0, 0],
  ["[[4,true],[6,false],[7,true]]", 11, 2],
  ["[[2,false],[5,true],[9,true]]", 14, 2],
  ["[[1000000,true],[1,false]]", 1_000_000, 1],
  ["[[0,true],[1000000,false]]", 0, 1],
  [JSON.stringify(Array.from({ length: 100 }, () => [10000, true])), 1_000_000, 100],
];
const invalid = [
  [null, "input-bound"], [[], "input-bound"], [" ".repeat(4097), "input-bound"], ["[", "invalid-json"],
  ["{}", "row-bound"], [JSON.stringify(Array.from({ length: 101 }, () => [0, false])), "row-bound"],
  ["[null]", "row-shape"], ["[[1,true,0]]", "row-shape"], ["[[1]]", "row-shape"],
  ['[["1",true]]', "row-value"], ["[[1,1]]", "row-value"], ["[[-0,true]]", "row-value"],
  ["[[-1,false]]", "row-value"], ["[[1.5,true]]", "row-value"], ["[[1e999,true]]", "row-value"],
  ["[[1e0,true]]", "number-notation"], ["[[1.0000000000000000001,true]]", "number-notation"],
  ["[[1000001,false]]", "row-value"], ["[[1000000,true],[1,true]]", "sum-bound"],
];
for (const v of valid) yes(...v);
for (const v of invalid) no(...v);

let state = 48319;
const next = n => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return Math.floor(state / 4294967296 * n);
};
let bounded = 0, overflow = 0;
for (let i = 0; i < 500; i++) {
  const rows = Array.from({ length: next(101) }, () => [next(i % 2 ? 20001 : 60001), next(4) !== 0]);
  const included = rows.filter(r => r[1]);
  const total = included.reduce((a, r) => a + BigInt(r[0]), 0n);
  for (const order of [rows, [...rows].reverse()]) {
    if (total > 1_000_000n) no(JSON.stringify(order), "sum-bound");
    else yes(JSON.stringify(order), Number(total), included.length);
  }
  if (total > 1_000_000n) overflow++;
  else bounded++;
}
console.log(JSON.stringify({ fixtures: valid.length + invalid.length, generatedInputs: 500,
  bounded, overflow, orderedChecks: 1000, seed: 48319 }));
