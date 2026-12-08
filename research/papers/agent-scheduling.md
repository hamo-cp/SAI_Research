# Scheduling background work on one inference slot

**R05 · Discrete-event simulation · 64 paired seeds · v1.0 · December 2026**

> Independent student technical report; not peer-reviewed.

## Abstract

Does checking for changes before running a model reduce the cost of a background agent without losing events? We simulated a non-preemptive inference server. A periodic audit restored most of the coverage lost by a change-only policy, but the gap in tail latency and the stress case limit the claim.

## Design

Sixty-four fixed, paired seeds generated the same eight-hour user and background traces for each of four policies. Policies: model call every five minutes, change gate only, change gate plus a ten-minute audit, and change gate plus a thirty-minute audit. The inference server has one non-preemptive slot. Interactive requests go first when the slot frees; they cannot interrupt a job already running. Audits are assumed able to see all events in the raw stream, even events invisible to the gate.

## Endpoints

We count model calls and background busy time within the eight-hour window, and report P95/P99 of user queue wait, not time to a complete response. Events at the end have a 30-minute follow-up window; the primary coverage metric counts those processed within ten minutes of arrival.

## Reference condition

At six background arrivals/hour, 10% invisible and 28 seconds background service, a ten-minute audit reduced scheduled calls from 96 to 38.86 and busy time from 44.80 to 18.13 minutes. P95 queue wait fell from 14.63 s to 5.47 s; P99 changed from 25.80 s to 22.09 s. On-time coverage was 99.406% vs 100% for fixed polling, and 89.987% for the gate alone.

## Stress and design implications

With higher event density and eight additional seconds per event in a batch, the P95 benefit disappeared. A longer non-preemptive job can block the foreground even when the foreground has priority. Reducing the service burst length or avoiding dispatch immediately before time-sensitive work is a distinct mitigation; this study did not test it.

## Limits and replication

The model uses assumed arrival and service distributions, not real trace captures. The raw audit does not fail in the generator; it may fail on a real system, changing the coverage. Runtime, compute energy and privacy impacts were not measured. Run the provided simulator with Node; it includes small invariants for missed-event recovery and no preemption. A real evaluation needs measured service distributions and independent event-ground-truth labels.

## Figure and evidence

![Foreground queue tail and timely coverage trade off. Percentages refer to events receiving a result within ten minutes in the synthetic reference condition.](../figures/agent-scheduling.svg)

- [Download report PDF](../pdf/agent-scheduling.pdf)
- [scheduling.json](../data/scheduling.json)
- [scheduling.cjs](../code/scheduling.cjs)

## References

- [llama.cpp benchmark: separating prompt processing and token generation](https://github.com/ggml-org/llama.cpp/tree/master/tools/llama-bench)
