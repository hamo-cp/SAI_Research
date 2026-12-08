# Evidence and exclusions

| Report | Archived evidence | Public edition |
|---|---|---|
| R01 | CPU01 prefix-cache paired log and prompt-placement simulation | Eight original numeric rows re-encoded as JSON, prompt recipe, and original synthetic simulation logic. Hashes of response messages are not included. |
| R02 | CPU01 ngram-mod pilot summary, raw rows and Python harness | All 12 rows with an allowlist of task, condition, round, timing and score fields. The executable harness is adapted; naming and packaging differ from the lab version. |
| R03 | Local gateway acceptance, E04/E05/E06 fixtures and Windows pilot | Aggregated and per-task observations; static calibration distinguished from local model responses. Includes standalone deterministic validators. |
| R04 | E01 Monte Carlo and E02 dependence simulation | Numeric artifacts and archived simulation logic (serialization normalized to JSON). A separate exact E01 enumerator checks the figures; the chart uses that enumeration, not simulated samples. |
| R05 | E03 discrete-event simulation | Numeric artifacts and seed-controlled simulator. No measured real-world scheduling results. |

No chat transcripts, collaboration threads, raw server logs, personal identifiers, hostname or local account paths, credentials, access tokens, or Git history are included. Some technical properties needed for replication (e.g. model version and quantization) are retained. Do not replace this filtered export with an archive of the private repository. The original sources remain private. Attribution and permission to redistribute any third-party contributions must be confirmed before public release.
