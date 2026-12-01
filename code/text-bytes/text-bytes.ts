/**
 * RUNTIME-1: the one way server code turns text into UTF-8 bytes.
 *
 * Bun 1.3.12 (the pinned runtime) has a `TextEncoder.prototype.encode` defect: for a string that is still an unflattened
 * concatenation (built with `+`, `+=`, a template literal, `concat`, `padEnd`, or a slice of such a string) made of 1,024 or
 * more ASCII characters followed by exactly one final character in U+0080..U+00FF (é, ñ, ·, ×, °, ², §, ...), it returns
 * one byte too few: the final character's two UTF-8 bytes are replaced by a single byte, usually 0x00 but sometimes a
 * stale byte left in memory (0x61, 0x65 and 0x6a were seen; RUNTIME-1 QA R1-1), so a check for a trailing 0x00 does not
 * find every case: compare the byte length with the UTF-8 length of the text instead. On well-formed text the other
 * text-to-bytes APIs we use were measured correct on that runtime, including `TextEncoder.prototype.encodeInto` and
 * `Buffer.from(text, 'utf8')` (see `text-bytes.test.ts`). Two more 1.3.12 defects are known: `Buffer.byteLength` counts a
 * lone surrogate as 2 bytes, not the 3 that `Buffer.from` writes, so database drivers send such text one byte short (QA
 * R1-2; refused before SQL by `sql-text-gate.ts`), and `new Response(ReadableStream<string>)` read in the same process
 * has the encode defect (QA R1-3; no server code enqueues strings). `runtime-text-behaviour.test.ts` says which of these
 * the running Bun has.
 *
 * `textToUtf8` therefore uses `Buffer.from(text, 'utf8')` where `Buffer` exists (Bun, and Bun-run tests of web code) and
 * returns a plain `Uint8Array` that owns its whole `ArrayBuffer` (offset 0, exact length), exactly what
 * `TextEncoder.encode` returns, so callers that read `.buffer` see only these bytes. In a browser (no `Buffer`), it uses
 * `TextEncoder`, which is correct there. Lone surrogates become U+FFFD (EF BF BD) on both paths, as WHATWG requires.
 *
 * `utf8Encoder` is a drop-in for `new TextEncoder()` at call sites that keep an encoder object: `encode` is `textToUtf8`,
 * `encodeInto` is the runtime's own (proven correct on 1.3.12 and later by the same test).
 *
 * The guard `text-bytes-guard.test.ts` refuses any other `TextEncoder` in server sources.
 */
type NodeBuffer = Uint8Array & { readonly buffer: ArrayBuffer }
type NodeBufferStatic = { from(text: string, encoding: 'utf8'): NodeBuffer }

const nodeBuffer = (globalThis as { Buffer?: NodeBufferStatic }).Buffer
const runtimeEncoder = new TextEncoder()

/** The UTF-8 bytes of `text` (lone surrogates as U+FFFD), correct on Bun 1.3.12 whatever way the string was built. */
export function textToUtf8(text: string): Uint8Array<ArrayBuffer> {
  if (!nodeBuffer) return runtimeEncoder.encode(text)
  const bytes = nodeBuffer.from(text, 'utf8')
  // A small Buffer may be a view into a shared pool: copy it so the result owns exactly its own bytes.
  if (bytes.byteOffset === 0 && bytes.buffer.byteLength === bytes.length) return new Uint8Array(bytes.buffer)
  return new Uint8Array(bytes)
}

/** Drop-in for `new TextEncoder()`: `encode` is `textToUtf8`; `encodeInto` is the runtime's (correct on 1.3.12). */
export const utf8Encoder: { readonly encoding: 'utf-8'; encode(text?: string): Uint8Array<ArrayBuffer>; encodeInto(text: string, destination: Uint8Array): TextEncoderEncodeIntoResult } = Object.freeze({
  encoding: 'utf-8' as const,
  encode: (text = '') => textToUtf8(text),
  encodeInto: (text: string, destination: Uint8Array) => runtimeEncoder.encodeInto(text, destination),
})
