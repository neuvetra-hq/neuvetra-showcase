# Case study: one wrong byte

Neuvetra stores report versions by fingerprint. If the bytes behind a fingerprint are ever wrong, nothing built on top of it can be trusted. This is the story of a defect found in the JavaScript runtime, and what was done about it. The code is in [`code/text-bytes`](../code/text-bytes).

## How it was found

A unit test passed on a developer machine and failed in the automated checks. The only difference was the runtime version: the checks use the exact version the deployed system runs (Bun 1.3.12), while the machine had a newer one.

The test built a text of a little over 4,000 characters ending in "é" and converted it to bytes. On the pinned version the result was one byte short.

## What the defect is

As measured in this project on Bun 1.3.12, `TextEncoder.prototype.encode(text)` returns wrong bytes when all three of these hold:

1. The text was built by joining pieces (with `+`, a template literal, `padEnd` and similar) and has not yet been read character by character.
2. It has at least 1,024 plain ASCII characters, and nothing else, before its last character.
3. Its last character is a single character in the range U+0080 to U+00FF, such as é, ñ, × or °.

The result is one byte too short: the last character's two bytes are replaced by one stray byte. With 1,023 characters before the é the result is correct; with 1,024 it is wrong.

A company name ending in "José" at the end of a long line of text has exactly this shape.

Bun 1.4.4 does not show the defect. Which release fixed it was not established.

## What was done

**Characterise before fixing.** A test maps the defect's whole shape: about 240,000 constructed cases and 20,000 random ones. It records what the raw function does on the running version and asserts that the replacement is correct on all of them ([`text-bytes.test.ts`](../code/text-bytes/text-bytes.test.ts)).

**One safe function.** All server code now converts text to bytes through one helper, which uses an API measured correct on the pinned runtime ([`text-bytes.ts`](../code/text-bytes/text-bytes.ts)).

**A guard.** A test scans the server sources and fails if the risky function appears anywhere outside the helper. Older files that cannot be edited, because their exact bytes are pinned by earlier review records, are allow-listed one by one with the reason each use is safe and the exact number of uses.

**Could stored data already be wrong?** Every stored or fingerprinted byte was traced to the API that produced it. Each either used a correct API or converted text that could not take the defect's shape. An independent reviewer then tried 25 ways of building strings, 19 kinds of ending and 40,000 random strings, and found nothing outside the stated boundary.

## The reviewer found a second defect

While checking the first one, the reviewer found another on the same runtime: `Buffer.byteLength` counts an unpaired surrogate (half of a two-part character such as an emoji) as two bytes when it takes three. The database client sizes its buffer with that count, so a text parameter containing such a character was sent one byte short, silently.

The reviewer also corrected an earlier claim. The stray byte from the first defect had been described as always zero. It is not; other values were observed. A check that had looked for a trailing zero byte therefore proved nothing, and that was said plainly at the time.

The fix for the second defect is a single gate in front of the database: any statement carrying ill-formed text is refused before anything is sent, with a plain sentence for the user ([`sql-text-gate.ts`](../code/text-bytes/sql-text-gate.ts)). A test sent 2,353 requests, one malformed text field at a time, through every write route, and confirmed that each was refused and that no row was written.

A last test asserts exactly which behaviour each known runtime version has, and fails on a version nobody has checked ([`runtime-text-behaviour.test.ts`](../code/text-bytes/runtime-text-behaviour.test.ts)). Whoever upgrades the runtime has to look.

## What it shows

- Run tests on the version that runs in production, not only the newest one.
- When a platform function is wrong, find the exact boundary before choosing a fix.
- A claim made during an investigation is still a claim. An independent reviewer overturned one of them here.
