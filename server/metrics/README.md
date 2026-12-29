# Agent Metrics

Runtime telemetry and offline retrieval evaluation share a versioned JSONL event
format (`server/metrics/data/YYYY-MM-DD.jsonl`) so one report script reads both.

```bash
npm run eval        # score tool retrieval against eval/cases.json
npm run metrics     # print summary report (--days 7 --kind runtime|eval|all)
```

## Event Types

- **Runtime (`kind: "runtime"`):** `turn.start`, `model.call`, `tool.call`, `confirmation`, `turn.end`
- **Eval (`kind: "eval"`):** `eval.start`, `eval.case`, `eval.end`

Every record includes `v`, `ts`, `kind`, `event`, `runId`, `ownerHash`, and `env`.
Account IDs are hashed with `METRICS_SALT`, and raw prompt/tool text is omitted
unless `METRICS_LOG_CONTENT=1`.

## Configuration (`server/.env`)

- `METRICS_SALT` — salt for hashing account IDs
- `METRICS_PRICE_IN_PER_MTOK`, `METRICS_PRICE_OUT_PER_MTOK`, `METRICS_PRICE_EMBED_PER_MTOK` — optional USD rates per million tokens
- `METRICS_ENABLED` (`1`), `METRICS_DIR` (`server/metrics/data`), `METRICS_RETAIN_DAYS` (`30`), `METRICS_LOG_CONTENT` (`0`)
- `EVAL_K` (`1,2,3,5`), `EVAL_MIN_SIMILARITY` (`0.13`)
