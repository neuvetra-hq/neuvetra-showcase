# Code excerpts

These are real files from Neuvetra's private repository. They are here to be read. Most do not run on their own, because the rest of the product is not in this repository.

Each file is an exact copy of the original. Comments mention internal work-order names such as `RUNTIME-1` or `CALC-1`, and reviewer finding numbers such as `R1-2`; these are the labels the team uses for orders and review findings.

| Folder | Files | Taken from | What to look at |
|---|---|---|---|
| [`text-bytes`](text-bytes) | `text-bytes.ts`, `text-bytes.test.ts`, `runtime-text-behaviour.test.ts`, `sql-text-gate.ts` | A reviewed branch awaiting the next release batch (22 November 2026) | The safe text-to-bytes helper, the test that maps a runtime defect, and the gate that refuses ill-formed text before the database. See [the case study](../docs/case-study-text-bytes.md). |
| [`frozen-report`](frozen-report) | `scope12-report-v1.ts` | Main branch (22 November 2026) | The frozen validator of the first Scope 1 and 2 report format: canonical JSON, exact decimal arithmetic, and a re-check of every count and total inside a stored report. This file's own bytes are pinned by a test and can never change. |
| [`factor-register`](factor-register) | `check_hub2025_registers_v3.py` | Main branch | The second, independent reader that checks every emission factor in the register against the cell of EPA's workbook it cites, using only the standard library. |

## Running the one folder that stands alone

`text-bytes` needs only [Bun](https://bun.sh):

```
cd code/text-bytes
bun test text-bytes.test.ts
```

`runtime-text-behaviour.test.ts` passes on Bun 1.3.12 and 1.4.4 and fails on any other version on purpose: it exists to make whoever changes the runtime re-check its behaviour.
