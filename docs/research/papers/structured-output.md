# Valid JSON is not a correct decision

**R03 · Local checks + deterministic and synthetic tests · v1.0 · December 2026**

> Independent student technical report; not peer-reviewed.

## Abstract

A local gateway returned the right content on four small tasks, but only two matched the response contract. A separate arithmetic study found the converse failure: valid JSON carrying wrong numbers. We separate transport, format, content and authorization and describe two deterministic checks that reduce different kinds of error.

## Gateway acceptance

Four local OpenClaw requests on LFM3-1.7B Q4_K_M tested extraction, arithmetic, missing evidence and Arabic comprehension; tools were disabled. All four returned the intended meaning, but the extraction wrapped JSON in Markdown and the arithmetic appended a justification. Four different prompts and different warm states make the CLI timings useful as a trace, not a latency benchmark.

## Structured arithmetic

In a separate Qwen fixture study (E04), two prompts with an example and two without were interleaved. Two of four replies passed raw schema and none passed expected-value checks; thus two bad values would have passed a syntax-only gate. E05 moved sum and count out of generation: on trusted bounded rows, a deterministic function rejected malformed and over-limit inputs. It passed 25 fixed fixtures and agreed with a BigInt oracle on 500 seeded inputs in two orders (1,000 checks). That does not validate the origin of the rows.

## Synthetic decision guard

In the archived 48-proposal guard calibration (24 positive, 24 negative), schema alone accepted 10 of 24 negative proposals. Adding trusted synthetic state cut this to 1 of 24; one wrong action remained and the resulting accepted set included 5 incorrect actions out of 18. Simulating stale state for two otherwise valid proposals rejected both. The comparison re-scores the same proposal set; a rejection is not a model abstention, and none of these gates ran a real tool. A counterexample mattered: the proposed card existed but was not the missing card the user requested. Testing membership did not establish intent.

## Uncertainty example

A separate calibration illustrates why zero observed failures would not prove safety. If the true risk is 5%, the chance of observing zero errors in 24 independent trials is about 29.2%; with only six independent worlds and perfect within-world dependence it rises to about 73.5%. The one-sided 95% upper limit, conditional on zero and independent equal-risk units, is 11.7% at 24 units and 39.3% at six, not zero.

## Diagnostic context

The Windows pilot saw an older Qwen load failure both with and without tool declarations, so declaration was not necessary for the observed failure. An alternate LFM3 model reached a median 10.18 generated tokens/s in three warm trials but satisfied none of their number-only checks. The failure cause remains unknown. No Debian comparison was performed; the OS link is a planned experiment, not evidence of a winner.

## Practical takeaway

Verify transport, parse a narrowed schema, validate values against an independent source, and check the current action preconditions outside the model. Measure exact-output and semantic pass rates separately and keep unexecuted proposals distinct from successful actions. The local sample is small, the worlds are synthetic and repeated, and the prototypes are not validated production controls.

## Figure and evidence

![Three distinct checks with different denominators. The scores are within each fixture set; they are not estimates of general model accuracy.](../figures/structured-output.svg)

- [Download report PDF](../pdf/structured-output.pdf)
- [gateway.json](../data/gateway.json)
- [totals.mjs](../code/totals.mjs)
- [verify-totals.mjs](../code/verify-totals.mjs)
- [zero-event-calibration.cjs](../code/zero-event-calibration.cjs)
- [verify-json.mjs](../code/verify-json.mjs)

## References

- [Berkeley Function Calling Leaderboard, ICML 2025](https://proceedings.mlr.press/v267/patil25a.html)
