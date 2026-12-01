# Neuvetra

Neuvetra is a web application for preparing corporate greenhouse-gas inventories (Scope 1, 2 and 3), starting with California's corporate reporting rule (SB 253). A company sets itself up, enters or imports its activity records with the bills that support them, and gets calculated emissions with the method, the factor and the supporting file traceable for every figure. Reports are stored as fixed, fingerprinted versions so that a reviewer can later check that nothing moved.

This repository is a **public showcase**. The product's source lives in a private repository; what is here is a description of the product and how it is built, plus a few real, unmodified pieces of its code chosen to show how the work is done.

> **Status, stated plainly.** Neuvetra is a private beta running on test data. No figure it produces has been reviewed by an independent assurance provider or signed off by an accountant, and nothing here is a claim of compliance with SB 253 or any other rule. Calculation methods are reviewed by AI reviewers, not by a qualified person.

## What works today

On the private staging system, as of 22 November 2026:

| Area | What it does |
|---|---|
| **Scope 1** | Natural gas, No. 2 fuel oil, gasoline and diesel vehicles, and refrigerant leaks, calculated from EPA's 2025 emission-factor tables. |
| **Scope 2** | Purchased electricity on both bases: location-based (EPA eGRID subregion rates) and market-based (certificates and contracts, with a ledger that stops a certificate being used twice, and the Green-e residual mix for the rest). |
| **Scope 3** | Purchases by spend, fuel- and energy-related activities, transport, waste, business travel and commuting, with each category's coverage and open questions stated. |
| **Records and evidence** | Entry forms, spreadsheet import with a row-by-row review, and uploaded bills kept as evidence. A file that has not been cleared is flagged, and a record that relies on it can only be approved one at a time, never in a group. Records are versioned; a correction never overwrites history. |
| **Reports** | A report is prepared as a frozen version: one document holding every record, figure, method and file fingerprint, identified by its SHA-256. It can be approved, compared with the previous version, and printed. |

Built and reviewed, switching on with the next database update: more Scope 1 fuels (propane, kerosene, residual oils and others), refrigerant blends and other fluorinated gases, and the screen an operator uses to clear uploaded files.

## What it does not do

- Reporting years other than calendar 2025, and fiscal years (in design).
- Process emissions and agricultural emissions. Reports say so.
- Purchased steam, heating and cooling; vehicle fuels other than gasoline and diesel (both built, in review).
- Reading bills with AI. Deliberately left out until a lawyer has reviewed how customer documents would be handled.
- External assurance. The product prepares material for an assurance provider; it does not replace one.

## How the numbers are kept honest

- **No factor is typed into code.** Every emission factor, warming potential and unit definition is read from a register file built from the publisher's own spreadsheet. A second, independent reader checks each register value against the spreadsheet cell it cites ([`code/factor-register`](code/factor-register)). The engine pins the register by SHA-256, and a test scans the engine for numeric literals.
- **Exact arithmetic.** Engines use decimal arithmetic end to end and round once, at the end. Unknown is never treated as zero: a missing gas is listed as missing and the total is marked incomplete.
- **Held, not guessed.** Where the published tables do not settle a case, the record is held with a plain sentence saying why. No row is borrowed from a neighbouring category.
- **Frozen reports.** A stored report version is validated by code that is itself frozen: the validator re-derives what it can from the document and refuses anything that does not add up ([`code/frozen-report`](code/frozen-report)).
- **Every sentence must be true.** A statement shown to a user has to be true in every state it can appear in. Reviewers treat an untrue sentence as a blocking defect, the same as a wrong figure.

## How it is built

Neuvetra is built by a solo founder working with AI coding agents (Anthropic's Claude). The founder sets the direction and takes the decisions. Agents write the code. A separate agent, which did not write the change, reviews every piece of work and tries to break it before it may merge. See [docs/how-it-is-built.md](docs/how-it-is-built.md).

Some numbers from the private repository on 22 November 2026:

- 836 commits since April 2026 and 127 pull requests.
- About 77,000 lines of TypeScript application code and 73,000 lines of TypeScript tests; about 13,600 lines of Python for the calculation engines and their tests.
- 3,809 automated tests passing across the web app, the API and the database package, plus the Python engine suites and tests that run against a real PostgreSQL server.
- 34 database migrations, each with a written runbook; the recent ones are applied through a guarded one-command tool.
- Eight checks on every pull request, including a full build of the deployment image.

## What is in this repository

| Path | What it is |
|---|---|
| [`docs/architecture.md`](docs/architecture.md) | How the system is put together. |
| [`docs/how-it-is-built.md`](docs/how-it-is-built.md) | The working process: orders, independent review, release batches. |
| [`docs/case-study-text-bytes.md`](docs/case-study-text-bytes.md) | A defect found in the JavaScript runtime, how it was characterised, and what was done about it. |
| [`code/`](code) | Real files from the product, copied unchanged except where [`code/README.md`](code/README.md) says otherwise. |

## Stack

TypeScript on Bun, with Elysia for the API and React 19, Vite and Tailwind for the web app. PostgreSQL with row-level security for storage. Python for the calculation engines, run as isolated child processes. GitHub Actions for checks, and a container image for deployment.

## Use of this material

See [NOTICE.md](NOTICE.md). The code is published to be read, not reused.
