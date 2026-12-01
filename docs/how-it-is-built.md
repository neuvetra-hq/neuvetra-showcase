# How Neuvetra is built

Neuvetra is built by one founder working with AI coding agents (Anthropic's Claude). This page describes the process honestly, including what it does not prove.

## Who does what

- **The founder** decides what the product is for, what it must never do, and what gets built next. Decisions that could reasonably go either way and are hard to undo stop for the founder. The founder also applies every database change to the hosted system by hand, with a one-command tool, after reading the runbook.
- **A coordinating agent** turns a goal into written work orders, hands them to developer agents, reads what comes back, and merges only what has passed review.
- **Developer agents** each take one order, work on their own branch, and hand back a written report: what changed, every new sentence a user can see, the tests they ran, and a section headed "Not verified".
- **Reviewer agents** did not write the change they review. Their brief is to prove the developer wrong: recompute figures their own way, attack the new code, and check that every sentence shown to a user is true in every state it can appear in.

By rule, only the founder changes the hosted database or the hosting settings. Developer and reviewer agents never touch anything hosted, and no agent is given a password.

## A work order, start to finish

1. **Order.** A written order names the goal, the files it may touch, the rules that bind it, and the tests it must add.
2. **Build.** The developer works on a branch and pushes once.
3. **Independent review.** The reviewer writes a verdict: pass, pass with follow-ups, or fail. A fail lists numbered findings with exact steps to reproduce.
4. **Rounds.** Findings go back to the developer; the same reviewer checks the fix. Some orders pass in one round. One screen has needed seven so far, each round finding something the last fix had opened.
5. **Batch.** Passed branches are combined and all checks run on the combined result.
6. **Merge.** Only on green checks, with the review reports attached to the pull request.

## Rules that came from mistakes

The rule book grows when something goes wrong. Some examples:

- **Run the scanning tests.** A batch once failed because a developer added two refusal codes without telling the screens how to handle them. A test that reads the source would have caught it; nobody had run it. Running it is now part of every order that adds a code.
- **State the limit that applied.** A sentence said "end of the reporting period" when the limit that actually applied was the end of calendar 2025. For a company with a July-to-June year the sentence was untrue. Sentences must name the real reason.
- **Do not guess who did it.** A form told a user "someone else changed this record" after the user's own save had gone through and only the confirmation was lost. The product now says only what it knows: that a newer version exists.
- **A total with records left out must say so.** A design review found that a total could print as complete while some records had been held back before calculation. The report format now stores a flag and prints "Incomplete" directly under such a total.

## What the reviews look like in practice

- For a calculation engine, the reviewer writes an independent program that reads the publisher's spreadsheet directly and recomputes every supported combination. One review made 45,050 comparisons against the engine and found no difference in the arithmetic, then failed the change anyway on four untrue statements in the surrounding screens.
- For a frozen file format, the design itself is reviewed before any code exists, and then each module is reviewed against an independent reference implementation in another language.
- For anything that stores or fingerprints bytes, tests run on the exact runtime version used in production as well as the current one. That is how a defect in the runtime itself was found; see [case-study-text-bytes.md](case-study-text-bytes.md).

## What this process does not prove

- A review by an AI agent is not a review by a qualified accountant or an assurance provider. Where a method question needs a human expert, it is written down as such and kept on a list for one.
- Tests run on test data. No real company's data has been through the system.
- Independent recomputation shows the code does what the published tables say. It does not show that the chosen method is the right one for a given company's circumstances.
