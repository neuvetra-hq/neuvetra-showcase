# Architecture

This is an overview written for the public. It describes how Neuvetra is put together and why, without the operational detail of the private system.

## The parts

```
 Browser (React)
      |
      v
 API server (TypeScript on Bun, Elysia)
      |            \
      |             \--> Calculation engines (Python, one child process per run)
      v
 PostgreSQL (row-level security, versioned records, frozen report versions)
      |
      v
 File storage (uploaded bills and other evidence)
```

- **Web app.** React 19 with Vite and Tailwind. It talks only to the API. A refusal is explained in plain words.
- **API server.** One TypeScript service. Every write goes through a contract that validates the request before any SQL runs, and through database functions that enforce the same rules again.
- **Database.** PostgreSQL. Each company's rows are isolated by row-level security. Records are stored as versions: a correction adds a version and names the one it corrects, so history is never overwritten and a save made on an out-of-date version is refused.
- **Calculation engines.** Python programs, one file per engine so that a single SHA-256 identifies exactly what ran. The server starts an engine as a separate process, passes it one request, and reads one answer. Engines do no network or database access.
- **Evidence.** Uploaded files are stored with their fingerprint. A file is not trusted because it was uploaded; it has to be cleared, and a record relying on an uncleared file is treated differently from one that is supported.

## Methods, registers and releases

A calculation method is a named, versioned thing, for example "stationary natural gas, EPA Hub 2025, version 3". Three things identify what produced a figure:

1. **The engine**, by the SHA-256 of its file.
2. **The register**, a JSON file of factors built from the publisher's spreadsheet, pinned by SHA-256. Each entry cites the workbook cell it came from. A separate reader, sharing no code with the builder, checks every entry against that cell.
3. **The release status.** A method is "released" only after a method review and a QA review are both recorded as passed and a release decision is recorded. Until then its figures are labelled as coming from an unreleased method.

The server checks at run time that the engine that ran is the engine the release names. A figure can never be described as coming from a released method that did not produce it.

## Results and reports

**Results** are live: they are recalculated from the current records and labelled as drafts.

A **report version** is frozen. Preparing a report writes one canonical JSON document containing the company setup, every record with its version, every result row, the methods and their fingerprints, counts, open issues and a change log against the previous version. The document and its CSV are stored with their SHA-256, and the database itself verifies those hashes.

The validator for a report format is frozen along with the format. It re-derives totals, counts and period checks from the document's own contents and refuses a document where anything disagrees. Opening an old version always runs the validator that belongs to its format, so a version stored today can still be checked years from now without relying on current code.

Approval is a separate, recorded act by a named member. If a record is corrected after approval, the version is shown as out of date; it is never silently updated.

## Guardrails that run on every change

- Type checking, linting and unit tests for the web app, the API and the database package.
- Engine test suites in Python, including worked examples recomputed from the publisher's tables.
- Tests against a real PostgreSQL server: tenant isolation, migrations, report storage.
- A full build of the deployment image, with a check that every file the code imports is actually copied into it.
- "Scanning" tests that read the source: every hold reason must have plain wording, every refusal code must be handled by the screens, no user-facing text may use words such as "verified" or "compliant", and no server code may use a text-encoding function known to be defective on the pinned runtime.

## Design choices worth naming

- **Refuse rather than accept.** Where a rule is ambiguous, the reading that cannot accept a wrong document wins.
- **Hold rather than guess.** A record the published tables do not cover is held with a reason; it is not approximated with a nearby factor.
- **One implementation of each rule.** The writer of a report and its validator share the same arithmetic. For the next report format, a second implementation in another language checks that arithmetic.
- **Nothing depends on a clock or a locale.** Dates are handled as whole days in UTC; decimals are strings; sort orders are explicit.
