# When speculative drafting helps a small CPU model

**R02 · Local pilot · 12 requests · v1.0 · December 2026**

> Independent student technical report; not peer-reviewed.

## Abstract

We tested whether llama.cpp’s ngram-mod draft mechanism helps synthetic structured responses without loading a second model. Short thresholds helped a repetitive copying fixture but hurt short arithmetic. Default drafting slowed copying in this pilot. This argues for task-specific testing, not a blanket setting change.

## Question

The mechanism predicts candidate tokens from repeated text. Verification can save work when many candidates are accepted; drafting and verifying unhelpful guesses can instead add overhead. We tested a short numeric call proposal and a long repetitive copy proposal.

## Method

CPU-only Ubuntu/WSL2, llama.cpp b13004, LFM3-1.7B Q4_K_M, 3 requested threads (2 logical CPUs visible to WSL), 2,048 context, one slot and warmed cache. We compared no drafting, default ngram-mod and short thresholds (n-match=8, n-min=2, n-max=16). The requested app-level actions were synthetic; the harness verified expected function names and arguments but did not run tools. Two rounds reversed the order of configs. Each config round started its own server and warmed it; the timings exclude startup.

## Results

Copy medians were 7.622 s without drafting, 8.099 s with default drafting, and 6.070 s with short thresholds. Arithmetic medians were 2.941 s, 2.908 s, and 3.248 s respectively. Across the two short-threshold copy trials, 80 of 96 drafted tokens were accepted; arithmetic accepted 4 of 32. Default copy accepted 32 of 120. All 12 responses matched the expected fixture. Acceptance counts are pooled within task and config; latency is medians, not a common-weight average across tasks.

## Interpretation

The condition with high acceptance also had shorter observed latency. That pattern is consistent with speculative verification saving work on recurring text, but the sample cannot identify a crossover or isolate threshold effects from run-to-run variation. The approximately 1% decrease for default arithmetic is not evidence of a useful speedup.

## Limits and replication

One model, two handcrafted inputs, two rounds, a single environment, no real tool execution, no concurrency and no held-out tasks. Copy and arithmetic differ in length and content, so do not attribute the contrast to length alone. The bundled harness can self-test without weights; a replication needs the referenced server and GGUF. Record raw candidate counts, wall time and output checks, expand the tasks, and avoid inferring energy savings from latency. For the measured ngram pilot, the GGUF SHA-256 was 5ba1edf4bc3571bf0a093335eb5adef0685a7a4196404a3f5e425af3545857bf.

## Figure and evidence

![Medians of two timed requests per condition and task; dots show the recorded trials. The chart reports latency, not tokens per second.](../figures/ngram-drafting.svg)

- [Download report PDF](../pdf/ngram-drafting.pdf)
- [ngram.json](../data/ngram.json)
- [ngram-pilot.py](../code/ngram-pilot.py)

## References

- [llama.cpp speculative decoding documentation](https://github.com/ggml-org/llama.cpp/blob/master/docs/speculative.md)
- [llama.cpp b13004 release artifacts](https://github.com/ggml-org/llama.cpp/releases/tag/b13004)
