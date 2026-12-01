Neuvetra
========

Neuvetra is a web app for preparing a company's greenhouse-gas inventory: Scope 1, 2 and 3. It starts with California's corporate reporting rule, SB 253. A company sets itself up, enters or imports its activity records along with the bills behind them, and gets calculated emissions where every figure can be traced back to a method, a published factor and a supporting file. A report is stored as a fixed version with a fingerprint, so a reviewer can check later that nothing has moved.

The product lives in a private repository. This one is here so people can see what it is and how it is put together. It has a few pages of explanation and a handful of real files from the codebase, copied as they are.

A word on status before anything else. Neuvetra is a private beta and runs on test data only. Nothing it produces has been looked at by an assurance provider or signed off by an accountant, and nothing in this repository is a claim that a report complies with SB 253 or any other rule.


What works today
----------------

This is the state of the private staging system as of late November 2026.

Scope 1 covers natural gas, No. 2 fuel oil, gasoline and diesel vehicles, and refrigerant leaks, calculated from EPA's 2025 emission factor tables.

Scope 2 covers purchased electricity on both bases. The location-based figure uses EPA's eGRID subregion rates. The market-based figure uses certificates and contracts, with a ledger that keeps one certificate from being counted twice, and the Green-e residual mix for whatever is left.

Scope 3 covers purchases by spend, fuel and energy related activities, transport, waste, business travel and commuting. Each category says what it covers and which questions are still open.

Records can be typed in or imported from a spreadsheet and reviewed row by row. Uploaded bills are kept as evidence. If a file has not been cleared yet, the record that leans on it is flagged and can only be approved on its own, never as part of a group. Records are versioned, so a correction adds a new version and the old one stays.

Preparing a report writes one document that holds every record, figure, method and file fingerprint. That document is identified by its SHA-256. It can be approved, compared with the version before it, and printed.

A few more things are built and reviewed and will switch on with the next database update: more Scope 1 fuels such as propane, kerosene and the residual oils, refrigerant blends and other fluorinated gases, and the screen an operator uses to clear uploaded files.


What it does not do
-------------------

It only handles calendar year 2025 for now. Fiscal years are being designed.

It does not calculate process emissions or agricultural emissions, and reports say so.

Purchased steam, heating and cooling are not live yet, and neither are vehicle fuels other than gasoline and diesel. Both are built and going through review.

It does not read bills with AI. That was left out on purpose until a lawyer has looked at how customer documents would be handled.

It is not a substitute for assurance. It prepares material for an assurance provider to check.


Keeping the numbers honest
--------------------------

No emission factor is typed into code. Every factor, warming potential and unit definition comes from a register file that is built from the publisher's own spreadsheet. A second reader, which shares no code with the first, checks each value against the spreadsheet cell it cites. You can read that checker in [code/factor-register](code/factor-register). The engine pins the register by its SHA-256, and a test scans the engine for stray numbers.

The arithmetic is exact. The engines use decimals from start to finish and round once at the end. Unknown is never treated as zero. If a gas is missing it is listed as missing and the total is marked incomplete.

When the published tables do not settle a case, the record is held and the user is told why in a plain sentence. Nothing is borrowed from a neighbouring row.

Stored reports are checked by code that is frozen along with the format. The validator works out what it can from the document itself and refuses anything that does not add up. That file is in [code/frozen-report](code/frozen-report).

Every sentence shown to a user has to be true in every state where it can appear. An untrue sentence blocks a change in the same way a wrong number does.


How it gets built
-----------------

I work on Neuvetra alone, with AI coding agents doing the implementation. I decide what gets built and I make the calls. The agents write the code, and a separate agent that did not write a change reviews it and tries to break it before it can merge. There is more about this in [docs/how-it-is-built.md](docs/how-it-is-built.md).

Some numbers from the private repository in late November 2026, for a sense of scale:

- 836 commits since April 2026 and 127 pull requests
- about 77,000 lines of TypeScript application code and 73,000 lines of TypeScript tests
- about 13,600 lines of Python for the calculation engines and their tests
- 3,809 automated tests passing across the web app, the API and the database package, on top of the Python engine tests and the tests that run against a real PostgreSQL server
- 34 database migrations, each with its own runbook
- eight checks on every pull request, one of which builds the full deployment image


What is in here
---------------

- [docs/architecture.md](docs/architecture.md) describes how the system fits together.
- [docs/how-it-is-built.md](docs/how-it-is-built.md) describes the working process and what it does and does not prove.
- [docs/case-study-text-bytes.md](docs/case-study-text-bytes.md) tells the story of a bug in the JavaScript runtime that one failing test led to.
- [code/](code) holds real files from the product. [code/README.md](code/README.md) says what each one is.


Stack
-----

TypeScript on Bun, with Elysia for the API and React 19, Vite and Tailwind for the web app. PostgreSQL with row-level security. Python for the calculation engines, each run as its own process. GitHub Actions for checks and a container image for deployment.


Using this material
-------------------

Please read [NOTICE.md](NOTICE.md). The short version is that the code is here to be read, not reused.
