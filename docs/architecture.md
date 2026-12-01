How Neuvetra is put together
============================

This is an overview for people outside the project. It explains the shape of the system and the reasoning behind it, and leaves out the operational detail of the private setup.


The parts
---------

```
 Browser (React)
      |
      v
 API server (TypeScript on Bun, Elysia)
      |            \
      |             \--> Calculation engines (Python, one process per run)
      v
 PostgreSQL (row-level security, versioned records, frozen report versions)
      |
      v
 File storage (uploaded bills and other evidence)
```

The web app is React 19 with Vite and Tailwind. It only ever talks to the API. When something is refused, the user gets the reason in plain words.

The API is a single TypeScript service. Every write passes through a contract that validates the request before any SQL runs. The database functions then enforce the same rules a second time.

The database is PostgreSQL. Row-level security keeps each company's rows apart. Records are stored as versions. A correction adds a version and names the one it corrects, so history is never overwritten, and a save made against an out-of-date version is refused.

The calculation engines are Python programs. Each engine is one file, so a single SHA-256 identifies exactly what ran. The server starts an engine as a separate process, hands it one request and reads one answer. Engines have no network or database access.

Uploaded files are stored with their fingerprint. A file is not trusted just because someone uploaded it. It has to be cleared, and a record that depends on an uncleared file is treated differently from one that is properly supported.


Methods, registers and releases
-------------------------------

A calculation method is a named, versioned thing. An example would be "stationary natural gas, EPA Hub 2025, version 3". Three things identify what produced a figure.

The first is the engine, identified by the SHA-256 of its file.

The second is the register. This is a JSON file of factors built from the publisher's spreadsheet and pinned by SHA-256. Every entry cites the workbook cell it came from. A separate reader, which shares no code with the builder, checks every entry against that cell.

The third is the release status. A method counts as released only after a method review and a QA review have both been recorded as passed and a release decision has been recorded. Until then its figures carry a label saying they come from an unreleased method.

At run time the server checks that the engine that actually ran is the one the release names. A figure can never be described as coming from a released method that did not produce it.


Results and reports
-------------------

Results are live. They are recalculated from the current records and labelled as drafts.

A report version is frozen. Preparing a report writes one canonical JSON document that contains the company setup, every record with its version, every result row, the methods and their fingerprints, the counts, the open issues and a change log against the previous version. The document and its CSV are stored with their SHA-256, and the database verifies those hashes itself.

The validator for a report format is frozen together with the format. It works out totals, counts and period checks from what is inside the document and refuses a document where anything disagrees. Opening an old version always runs the validator that belongs to its format, so a version stored today can still be checked years from now without depending on whatever the code looks like then.

Approval is a separate act, recorded against a named member. If a record is corrected after approval, the version shows as out of date. It is never quietly updated.


What runs on every change
-------------------------

- type checking, linting and unit tests for the web app, the API and the database package
- the Python engine tests, including worked examples recomputed from the publisher's tables
- tests against a real PostgreSQL server covering tenant isolation, migrations and report storage
- a full build of the deployment image, with a check that every file the code imports really is copied into it
- tests that read the source code itself. Every hold reason must have plain wording. Every refusal code must be handled by the screens. No user-facing text may use words like "verified" or "compliant". No server code may call a text-encoding function that is known to be broken on the pinned runtime.


A few choices worth naming
--------------------------

Refuse before accepting. Where a rule can be read two ways, the reading that cannot let a wrong document through wins.

Hold before guessing. A record the published tables do not cover is held with a reason. It is not approximated with a nearby factor.

One implementation per rule. The code that writes a report and the code that validates it share the same arithmetic. For the next report format, a second implementation in another language checks that arithmetic as well.

No clocks and no locales. Dates are whole days in UTC, decimals are strings, and sort orders are spelled out.
