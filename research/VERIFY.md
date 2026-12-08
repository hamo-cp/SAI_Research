# Verify the evidence

From the repository root: `python code/check-evidence.py`. Use current Python 3 and Node.js. No model, network connection, new experiment, or account is required for these artifact checks. The test reproduces archived simulations and deterministic fixtures; it does not reproduce historical CPU timings.

- `node code/prefix-simulation.cjs`: checks prefix accounting identities and the alternating-template negative control.
- `node code/verify-json.mjs` and `node code/verify-totals.mjs`: 25 fixed schema fixtures and 25 separate totals fixtures, plus 1,000 oracle comparisons.
- `python code/ngram-pilot.py --selftest`: tests scorer and aggregation without a model.
- `python code/enumerate-evidence.py`: verifies exact E01 endpoints and the break-even calculation.
- `node code/verification.cjs`, `node code/dependence.cjs`, `node code/scheduling.cjs`: reproduce archived numerical outputs. Scheduling includes small model invariants.
- Optional figure rebuild: install Matplotlib in your own environment and run `python code/build-reports.py`.
- Optional R02 hardware replication: from a newer shell on a test machine, use an existing trusted llama-server b13004 binary and matching GGUF: `python code/ngram-pilot.py --server /path/to/llama-server --model /path/to/model.gguf --threads 3 --rounds 2 --out ./fresh-run`. The harness starts a temporary loopback server and never executes the synthetic proposed tool calls. Do not commit the new run’s raw logs or metadata. Allow for the local machine's RAM and CPU limits. Do not compare new runs with the archived pilot unless the experimental differences are disclosed.
