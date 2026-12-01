About these files
=================

These are real files from Neuvetra's private repository, copied exactly as they are. They are here to be read. Most of them will not run on their own, because the rest of the product is not in this repository.

You will see labels such as RUNTIME-1 or CALC-10 in the comments, and finding numbers such as R1-2. Those are the names used inside the project for work orders and review findings.


text-bytes
----------

Four files: text-bytes.ts, text-bytes.test.ts, runtime-text-behaviour.test.ts and sql-text-gate.ts. They come from a reviewed branch that was waiting for the next release batch in late November 2026.

This is the helper that turns text into bytes safely, the test that maps a bug in the runtime, and the gate that refuses ill-formed text before it reaches the database. The background is in [the case study](../docs/case-study-text-bytes.md).


frozen-report
-------------

One file, scope12-report-v1.ts, from the main branch in late November 2026.

This is the frozen validator for the first Scope 1 and 2 report format. It does canonical JSON and exact decimal arithmetic, and it re-checks every count and total inside a stored report. The bytes of this file are pinned by a test, so it can never change.


factor-register
---------------

One file, check_hub2025_registers_v3.py, from the main branch.

This is the second, independent reader. It checks every emission factor in the register against the cell of EPA's workbook that the register cites, and it uses nothing outside Python's standard library.


Running the folder that stands alone
------------------------------------

The text-bytes folder only needs [Bun](https://bun.sh).

```
cd code/text-bytes
bun test text-bytes.test.ts
```

runtime-text-behaviour.test.ts passes on Bun 1.3.12 and 1.4.4 and fails on any other version. That is on purpose. It exists to make whoever changes the runtime check its behaviour again.
