# A warm model still has to read the prompt

**R01 · Local measurement + separate simulation · v1.0 · December 2026**

> Independent student technical report; not peer-reviewed.

## Abstract

We separated loading model weights from processing the prompt. With a resident LFM3-1.7B Q4_K_M model, enabling the reuse of a primed prefix cut the median full-request latency by about 92% in four paired trials. Decode time barely moved. The speedup was real for the workload; the output failed the exact-match criterion in every run.

## Question

Does a loaded model make a long prompt cheap? Not necessarily: weight residency and reuse of already-computed prompt state are separate. We expected a change in prompt processing, not generation.

## Method

On CPU, llama.cpp b13004 (a105b1924), local POST /completion, one resident quantized model. Each of four blocks used a block-specific ID, 90 numbered sentences (“Row i is a blue cube.”), and the suffix “Answer with MARBLE only. Answer:”. Each timed request was preceded by the same prompt with n_predict=0 and cache_prompt=true. The timed request used seed 42, temperature 0, n_predict=8, reasoning budget 0 and no streaming. Within each pair only cache_prompt changed; order alternated yes/no, no/yes, yes/no, no/yes. Wall time ended when the complete response had arrived.

## Results

Without reuse, all 735 input tokens were processed; with reuse 731 were cached and 4 processed. Median wall latency fell from 24.6435 s to 1.896 s. Medians for prompt processing were 23.917 s and 1.157 s; decoding eight output tokens took about 0.72 s in both. The paired differences are shown individually below. Outputs matched by hash within each pair, but all eight hit the output cap and none returned exactly MARBLE.

## Separate simulation

A deterministic one-entry surrogate compared putting variable input before versus after a fixed template. For a 512-token synthetic template, grouping four related requests reduced counted input work by 70.46%; introducing a new template every fifth request cut that saving to 42.28%. Alternation eliminated it. These are counts of abstract tokens, not elapsed times or an evaluation of a real cache policy.

## Interpretation and limits

This experiment establishes a narrow prefill effect, not that OpenClaw is 13 times faster, that generation improved, or that cache reuse preserves quality across prompts. The initial priming cost is excluded; a one-off prompt will not get this result. We did not measure time to first token, isolate process memory peaks, or run unrelated suffixes. The filename hash in the lab note described a candidate weight file, not a verified handle held by the running process.

## Reproduction and next test

The evidence file preserves all eight timing rows. Re-run the abstract simulation with the linked Node script. For a hardware replication follow the method above on a loopback server, preserve the four pairing blocks, report both priming and measured requests, and compare cold, resident-fresh and resident-reused conditions. Then vary suffixes, template switching and output length; use streaming to measure first content separately.

## Figure and evidence

![Paired request times on a common scale. Lines join two measurements of the same synthetic input; values exclude the cache-priming request.](../figures/prefix-reuse.svg)

- [Download report PDF](../pdf/prefix-reuse.pdf)
- [prefix.json](../data/prefix.json)
- [prefix-simulation.cjs](../code/prefix-simulation.cjs)

## References

- [llama.cpp server API, revision a105b1924](https://github.com/ggml-org/llama.cpp/blob/a105b1924/tools/server/README.md)
