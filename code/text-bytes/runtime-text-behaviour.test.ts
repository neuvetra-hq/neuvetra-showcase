/**
 * RUNTIME-2 (QA R1-1 follow-up): which text-to-bytes behaviour the running Bun has, ASSERTED per known version.
 * `text-bytes.test.ts` only records the TextEncoder defect, so it would pass silently if an upgrade removed (or changed)
 * it. This file fails on a Bun version not in the table below: whoever moves the pin must re-run the RUNTIME-1 and
 * RUNTIME-2 characterisation on the new version and add its row (and can then drop workarounds the new row makes unnecessary).
 *
 * Measured 22 Nov 2026 on the pinned 1.3.12 (CI, staging image) and this machine's 1.4.4.
 */
import { expect, test } from 'bun:test'

interface Behaviour {
  /** `new TextEncoder().encode('a'.repeat(1024) + 'é')` (a rope) returns one byte too few. */
  encodeDropsLatin1Tail: boolean
  /** `Buffer.byteLength('\ud83d')` (a lone surrogate; `Buffer.from` writes 3 bytes, EF BF BD). */
  byteLengthLoneSurrogate: number
  /** `new Response(ReadableStream<string>)` read in-process returns one byte too few for the same rope. */
  streamStringDropsLatin1Tail: boolean
  /** `String.prototype.isWellFormed` exists (the SQL text gate uses it). */
  isWellFormed: boolean
}
export const KNOWN_BUN_TEXT_BEHAVIOUR: Readonly<Record<string, Behaviour>> = {
  '1.3.12': { encodeDropsLatin1Tail: true, byteLengthLoneSurrogate: 2, streamStringDropsLatin1Tail: true, isWellFormed: true },
  '1.4.4': { encodeDropsLatin1Tail: false, byteLengthLoneSurrogate: 3, streamStringDropsLatin1Tail: false, isWellFormed: true },
}

async function measure(): Promise<Behaviour> {
  const rope = () => 'a'.repeat(1024) + 'é' // 1,026 UTF-8 bytes
  const stream = new ReadableStream<string>({ start(controller) { controller.enqueue(rope()); controller.close() } })
  return {
    encodeDropsLatin1Tail: new TextEncoder().encode(rope()).length !== 1026,
    byteLengthLoneSurrogate: Buffer.byteLength('\ud83d'),
    streamStringDropsLatin1Tail: (await new Response(stream as unknown as ReadableStream<Uint8Array>).arrayBuffer()).byteLength !== 1026,
    isWellFormed: typeof (String.prototype as { isWellFormed?: unknown }).isWellFormed === 'function',
  }
}

test('RUNTIME-2: this Bun version is known, and its text-to-bytes behaviour is exactly the recorded one', async () => {
  const observed = await measure()
  console.log(`[RUNTIME-2] bun ${Bun.version}: ${JSON.stringify(observed)}`)
  const expected = KNOWN_BUN_TEXT_BEHAVIOUR[Bun.version]
  if (!expected) throw new Error(`Bun ${Bun.version} is not characterised: run text-bytes.test.ts, sql-text-gate-postgres.test.ts and this file's measure() on it, then add its row (observed: ${JSON.stringify(observed)}).`)
  expect(observed).toEqual(expected)
})
