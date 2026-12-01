One wrong byte
==============

Neuvetra stores report versions by fingerprint. If the bytes behind a fingerprint are ever wrong, nothing built on top of them can be trusted. This is the story of a bug that turned up in the JavaScript runtime, and what was done about it. The code is in [code/text-bytes](../code/text-bytes).


How it was found
----------------

A unit test passed on a development machine and failed in the automated checks. The only difference between the two was the runtime version. The checks use the exact version the deployed system runs, Bun 1.3.12, and the machine had a newer one.

The test built a piece of text a little over 4,000 characters long, ending in "é", and converted it to bytes. On the pinned version the result came back one byte short.


What the bug is
---------------

As measured in this project on Bun 1.3.12, `TextEncoder.prototype.encode(text)` returns the wrong bytes when three things are all true.

The text was built by joining pieces together, with `+`, a template literal, `padEnd` or something similar, and it has not yet been read character by character.

It has at least 1,024 plain ASCII characters, and nothing else, before its last character.

Its last character is a single character in the range U+0080 to U+00FF, such as é, ñ, × or °.

When all three hold, the result is one byte too short. The two bytes of the last character are replaced by a single stray byte. With 1,023 characters in front of the é the answer is right. With 1,024 it is wrong.

A company name ending in "José" at the end of a long line of text has exactly that shape.

Bun 1.4.4 does not show the problem. Which release fixed it was not pinned down.


What was done
-------------

The first step was to map the bug before touching anything. A test covers its whole shape with about 240,000 constructed cases and 20,000 random ones. It records what the raw function does on whatever version is running, and it asserts that the replacement is correct for every case. That test is [text-bytes.test.ts](../code/text-bytes/text-bytes.test.ts).

Then all server code was moved onto one helper for turning text into bytes. The helper uses an API that was measured to be correct on the pinned runtime. It is [text-bytes.ts](../code/text-bytes/text-bytes.ts).

A guard test scans the server sources and fails if the risky function shows up anywhere outside the helper. Some older files cannot be edited, because their exact bytes are pinned by earlier review records. Those are listed one by one, each with the reason its use is safe and the exact number of times it appears.

The harder question was whether stored data could already be wrong. Every stored or fingerprinted byte was traced back to the API that produced it. Each one either came from a correct API or converted text that could not take the bug's shape. An independent reviewer then tried 25 ways of building strings, 19 kinds of ending and 40,000 random strings, and found nothing outside the boundary described above.


The reviewer found a second bug
-------------------------------

While checking the first one, the reviewer found another on the same runtime. `Buffer.byteLength` counts an unpaired surrogate, which is half of a two-part character such as an emoji, as two bytes when it actually takes three. The database client sizes its buffer from that count, so a text parameter containing such a character went out one byte short, with no error.

The reviewer also corrected something that had been said earlier. The stray byte from the first bug had been described as always zero. It is not. Other values were observed. A check that had looked for a trailing zero byte therefore proved nothing, and that was written down as soon as it was known.

The fix for the second bug is one gate in front of the database. Any statement carrying ill-formed text is refused before anything is sent, and the user gets a plain sentence. That gate is [sql-text-gate.ts](../code/text-bytes/sql-text-gate.ts). A test sent 2,353 requests through every write route, each with one malformed text field, and confirmed that every one was refused and that no row was written.

One last test asserts which behaviour each known runtime version has, and fails on a version nobody has checked. Whoever upgrades the runtime has to look. That one is [runtime-text-behaviour.test.ts](../code/text-bytes/runtime-text-behaviour.test.ts).


What I took from it
-------------------

Run the tests on the version that runs in production, not only on the newest one.

When a platform function is wrong, find the exact boundary before choosing a fix.

A claim made in the middle of an investigation is still only a claim. A second pair of eyes overturned one of them here.
