# Verification helps when it adds evidence

**R04 · Simulation + population enumeration · v1.0 · December 2026**

> Independent student technical report; not peer-reviewed.

## Abstract

In a synthetic belief-updating problem, spending the same verification budget on an independent source reduced decision error; re-reading the original source increased it when treated as independent. A companion experiment tested a diagnostic for shared failures without observing the ground truth.

## E01 design

The truth is binary with positive prior 0.15. Five reports have symmetric error 0.18. Two reports copy a common origin with probability c, otherwise they provide separate reads. An extra source has error 0.05 when independent and copies the origin with probability ρ. Given a fixed 10% budget, we compared random checking with checking the cases closest to the decision boundary. The shipped simulation uses eight fixed seeds and 40,000 rows per seed and condition.

## E01 result

In the always-copy condition, exact population enumeration for grouped evidence gave 7.2252% error without checking, 6.7359% with random independent checking, 3.2687% with targeted independent checking and 7.9498% with targeted copying. The archived JSON contains Monte Carlo estimates; they differ slightly. The two worlds and all joint reports can be enumerated. At the boundary, the selected layer has mass 0.1222128: the budget uniformly selects a share 0.10/0.1222128 of that layer.

## Sensitivity

With fixed baseline targeting, total error is linear in ρ between the independent and copying endpoints. Interpolating the rounded values yields break-even near ρ=0.845. That is not a threshold for real agents. Treating genuinely independent sources as copies discards information, and an improvement in error need not improve log loss: report both when evaluating probabilities.

## E02: diagnostic without truth labels

A second model uses five symmetric ±1 reports and the covariance between two disjoint agreement products, R·A and D·F. Under its conditional independence and symmetric-error assumptions this covariance vanishes; a common shock to all sources can make it nonzero. With 2,000 draws per run, 100 fixed-seed runs, and a heuristic |z|>3 threshold, the diagnostic flagged 100/100 runs at a 40% shared shock but only 10/100 at 10% and 3/100 at 5%; none in the specified clean scenarios.

## Interpretation and limits

Dependence changes how much new information a check adds. A low alert rate for weak shocks means silence is not proof of independence. A positive alert is not proof of copying, either. The simulations share synthetic symmetric noise assumptions, known generating distributions and particular priors; they do not test deployed models, humans, or actual sources, or establish novelty.

## Reproduction

Run both Node scripts and compare numeric values against the two archived JSON files. The E01 chart uses exact population numbers; the reproducibility bundle includes a separate enumerator. A future claim needs an independently annotated real-source dataset or alternative dependence structures, asymmetric errors, time drift and preregistered diagnostic thresholds.

## Figure and evidence

![Exact population enumeration for an always-copy condition (not sampled Monte Carlo error). These values are conditional on the specified model.](../figures/independent-evidence.svg)

- [Download report PDF](../pdf/independent-evidence.pdf)
- [verification.json](../data/verification.json)
- [dependence.json](../data/dependence.json)
- [verification-exact.json](../data/verification-exact.json)
- [verification.cjs](../code/verification.cjs)
- [dependence.cjs](../code/dependence.cjs)
- [enumerate-evidence.py](../code/enumerate-evidence.py)
