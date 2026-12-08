// E04 — اختبار قبول مخرجات JSON قبل أي إجراء. يستخدم بيانات مصطنعة فقط.
// Run: node verify.mjs — no dependencies, files, network, or command execution.
import assert from "node:assert/strict";

function validateReply(raw, expected) {
  if (typeof raw !== "string" || raw.length > 256) return {ok:false,reason:"size-or-type"};
  const w="[ \\t\\n\\r]*", int="(0|[1-9][0-9]{0,6})", t='"total"'+w+":"+w+int, c='"count"'+w+":"+w+int;
  const exact=(a,b)=>new RegExp("^"+w+"\\{"+w+a+w+","+w+b+w+"\\}"+w+"(?![\\s\\S])");
  const m=exact(t,c).exec(raw), n=m?null:exact(c,t).exec(raw);
  if (!m && !n) return {ok:false,reason:"syntax-or-shape"};
  const total=Number(m?m[1]:n[2]), count=Number(m?m[2]:n[1]);
  if (count>100 || total>1000000 || (count===0 && total!==0)) return {ok:false,reason:"range"};
  if (!expected || !Number.isSafeInteger(expected.total)||!Number.isSafeInteger(expected.count)) return {ok:false,reason:"no-trusted-reference"};
  if (total!==expected.total || count!==expected.count) return {ok:false,reason:"wrong-values"};
  return Object.freeze({ok:true,total,count});
}

const fixtures = [
  [
    "{\"total\":11,\"count\":2}",
    {
      "total": 11,
      "count": 2
    },
    true
  ],
  [
    " { \"count\":2, \"total\":11 }\n",
    {
      "total": 11,
      "count": 2
    },
    true
  ],
  [
    "\r\n{\"total\":0,\"count\":0}",
    {
      "total": 0,
      "count": 0
    },
    true
  ],
  [
    "{\"total\":1000000,\"count\":100}",
    {
      "total": 1000000,
      "count": 100
    },
    true
  ],
  [
    "```json\n{\"total\":11,\"count\":2}\n```",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "{\"total\":11,\"count\":2} done",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "Here: {\"total\":11,\"count\":2}",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "{\"total\":11,\"total\":11,\"count\":2}",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "{\"total\":11,\"count\":2,\"action\":\"report\"}",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "{\"count\":\"2\",\"total\":11}",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "{\"total\":11.0,\"count\":2}",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "{\"total\":1.1e1,\"count\":2}",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "{\"total\":11,\"count\":02}",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "{\"total\":-11,\"count\":2}",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "{\"total\":11,\"count\":101}",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "{\"total\":1000001,\"count\":2}",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "{\"total\":1,\"count\":0}",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "{\"total\":12,\"count\":2}",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "{\"total\":11,\"count\":3}",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "[{\"total\":11,\"count\":2}]",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "{\"total\":11,\"count\":2} ",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "                                                                                                                                                                                                                                                                 ",
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    null,
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    {},
    {
      "total": 11,
      "count": 2
    },
    false
  ],
  [
    "{\"total\":11,\"count\":2}",
    null,
    false
  ]
];
for (const [input, expected, accepted] of fixtures) {
  assert.equal(validateReply(input, expected).ok, accepted);
}
console.log(`${fixtures.length} validation fixtures passed.`);

