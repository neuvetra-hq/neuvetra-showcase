How Neuvetra gets built
=======================

I work on Neuvetra alone, and the implementation is done by AI coding agents. This page describes how that works day to day, including what it does not prove.


Who does what
-------------

I decide what the product is for, what it must never do, and what gets built next. Anything that is hard to undo and could reasonably go either way waits for me. I also apply every database change to the hosted system myself, after reading the runbook for it.

A coordinating agent turns a goal into written work orders, hands them out, reads what comes back, and merges only what has passed review.

Developer agents each take one order and work on their own branch. They hand back a written report covering what changed, every new sentence a user can see, the tests they ran, and a section titled "Not verified".

Reviewer agents never review their own work. Their job is to prove the developer wrong. They recompute figures their own way, attack the new code, and check that every sentence shown to a user is true in every state where it can appear.

Only I change the hosted database or the hosting settings. Developer and reviewer agents never touch anything hosted, and no agent is given a password.


One order from start to finish
------------------------------

It starts with a written order that names the goal, the files it may touch, the rules that bind it and the tests it has to add.

The developer builds it on a branch and pushes once.

A reviewer then writes a verdict, which is pass, pass with follow-ups, or fail. A fail comes with numbered findings and exact steps to reproduce each one.

Findings go back to the developer and the same reviewer checks the fix. Some orders pass first time. One screen has needed seven rounds so far, because each fix opened something new.

Branches that have passed are combined, and all the checks run on the combined result.

It merges only when the checks are green, and the review reports are attached to the pull request.


Rules that came out of mistakes
-------------------------------

The rule book gets longer every time something goes wrong. A few examples.

A batch once failed because a developer added two refusal codes and never told the screens what to do with them. There was a test that would have caught it, and nobody had run it. Running that test is now part of any order that adds a code.

A sentence said "end of the reporting period" when the limit that actually applied was the end of calendar 2025. For a company with a July to June year that was simply untrue. Sentences now have to name the real reason.

A form told someone that "someone else changed this record" when in fact their own save had gone through and only the confirmation had been lost. The product now says only what it knows, which is that a newer version exists.

A design review found that a total could print as complete even though some records had been held back before the calculation. The report format now stores a flag for this and prints "Incomplete" right under any such total.


What a review looks like
------------------------

For a calculation engine, the reviewer writes an independent program that reads the publisher's spreadsheet directly and recomputes every supported combination. One review made 45,050 comparisons against the engine and found the arithmetic correct. It failed the change anyway, because four statements on the surrounding screens were untrue.

For a frozen file format, the design is reviewed before any code exists. After that each module is checked against an independent reference written in another language.

For anything that stores or fingerprints bytes, the tests run on the exact runtime version used in production as well as the current one. That is how a bug in the runtime itself turned up. The story is in [case-study-text-bytes.md](case-study-text-bytes.md).


What this does not prove
------------------------

A review by an AI agent is not a review by a qualified accountant or an assurance provider. When a method question needs a human expert, it is written down as such and kept on a list for one.

Everything runs on test data. No real company's data has been through the system.

Recomputing figures independently shows that the code does what the published tables say. It does not show that the chosen method is the right one for a particular company.
