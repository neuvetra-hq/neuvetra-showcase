/**
 * RUNTIME-1: documents the Bun 1.3.12 `TextEncoder.encode` defect and proves `textToUtf8` / `utf8Encoder` over its whole
 * shape space. Passes on every runtime: it ASSERTS the helper is exact, and only RECORDS (console line, never a failure)
 * whether this runtime's raw `TextEncoder.encode` misbehaves and whether every misbehaving case fits the documented boundary.
 *
 * Documented boundary (measured on 1.3.12, 22 Nov 2026): `encode(s)` is wrong exactly when
 *   (1) s is an unflattened rope: built by `+`, `+=`, a template literal with a substitution, `String.prototype.concat`,
 *       `padEnd`/`padStart`, `reduce` of `+`, or a slice of such a string; and not since read character by character
 *       (`charCodeAt`, `at`, `endsWith`, `JSON.stringify(s)`, a regular expression, ... flatten it; `length`, `===`, `includes`,
 *       `slice(0)` do not); flat strings (literals, `JSON.parse`, `TextDecoder`, `Buffer#toString`, `Request#text`,
 *       `Array#join`, `replace`, `toLowerCase`, `normalize`, `JSON.stringify` output and its slices) are never affected;
 *   (2) s has at least 1,024 characters before its last one, all ASCII (U+0000..U+007F), and
 *   (3) its last character is in U+0080..U+00FF.
 * Conditions (2) and (3) with a rope are necessary; they are also sufficient for every way of building listed in (1) except a
 * slice of a rope, which is wrong for some rope structures (`('y' + (p + 'é')).slice(1)`) and right for others
 * (`('y' + p + 'é').slice(1)`). Then the result has one byte too few: the last character's two bytes become one byte,
 * usually 0x00 but sometimes a stale byte (0x61, 0x65, 0x6a seen; QA R1-1). On well-formed text `encodeInto`,
 * `TextEncoderStream`, `Buffer.from`/`write`, `Response`/`Request`/`Blob`/`File` bodies, `Bun.write`, `node:fs`,
 * `Bun.CryptoHasher`, `node:crypto`, `Bun.hash` and `btoa` were measured correct. Not correct on 1.3.12: `Buffer.byteLength`
 * of a lone surrogate (2, not 3), and so both PostgreSQL clients' parameter writers for such text (QA R1-2; see
 * sql-text-gate.ts), and `new Response(ReadableStream<string>)` read in-process (QA R1-3).
 * This file only RECORDS the raw defect; it will not notice the defect disappearing on an upgrade.
 * `runtime-text-behaviour.test.ts` asserts which behaviour each known Bun version has and fails on an unknown version.
 */
import { describe, expect, test } from 'bun:test'
import { textToUtf8, utf8Encoder } from './text-bytes'

/** Independent WHATWG UTF-8 encoder (lone surrogates as U+FFFD), written from the code points. */
function reference(text: string): Uint8Array {
  const out: number[] = []
  for (let i = 0; i < text.length; i++) {
    let cp = text.charCodeAt(i)
    if (cp >= 0xd800 && cp <= 0xdbff && i + 1 < text.length) {
      const low = text.charCodeAt(i + 1)
      if (low >= 0xdc00 && low <= 0xdfff) { cp = 0x10000 + ((cp - 0xd800) << 10) + (low - 0xdc00); i++ } else cp = 0xfffd
    } else if (cp >= 0xd800 && cp <= 0xdfff) cp = 0xfffd
    if (cp < 0x80) out.push(cp)
    else if (cp < 0x800) out.push(0xc0 | (cp >> 6), 0x80 | (cp & 63))
    else if (cp < 0x10000) out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63))
    else out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63))
  }
  return Uint8Array.from(out)
}
const equal = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((v, i) => v === b[i])

/** Ways the product builds strings: each returns a FRESH string with exactly this content (prefix + tail). */
type Builder = (prefix: string, tail: string) => string
const flat = (s: string): string => JSON.parse(JSON.stringify(s))
const BUILDERS: Record<string, Builder> = {
  'flat (database / JSON.parse)': (p, t) => flat(p + t),
  'plus': (p, t) => flat(p) + flat(t),
  'template': (p, t) => `${flat(p)}${flat(t)}`,
  'concat()': (p, t) => flat(p).concat(flat(t)),
  'plus-equals loop': (p, t) => { let s = ''; for (let i = 0; i < p.length; i += 97) s += p.slice(i, i + 97); s += t; return s },
  'join then plus': (p, t) => p.split('').join('') + t,
  'join (flat)': (p, t) => [p, t].join(''),
  'padEnd': (p, t) => flat(p).padEnd(p.length + t.length, flat(t)),
  'slice of rope': (p, t) => ('#' + flat(p) + flat(t)).slice(1),
  'slice of nested rope': (p, t) => ('#' + (flat(p) + flat(t))).slice(1),
  'slice(0) of rope': (p, t) => (flat(p) + flat(t)).slice(0),
  'three-piece rope': (p, t) => flat(p.slice(0, p.length >> 1)) + (flat(p.slice(p.length >> 1)) + flat(t)),
}
const isAscii = (s: string) => { for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) > 0x7f) return false; return true }
/** The documented boundary, as a predicate on content (shape: only the rope builders can trigger it). */
const ROPE_BUILDERS = new Set(['plus', 'template', 'concat()', 'plus-equals loop', 'join then plus', 'padEnd', 'slice of rope', 'slice of nested rope', 'slice(0) of rope', 'three-piece rope'])
const inBoundary = (builder: string, s: string) => {
  const last = s.charCodeAt(s.length - 1)
  return ROPE_BUILDERS.has(builder) && s.length >= 1025 && last >= 0x80 && last <= 0xff && isAscii(s.slice(0, -1))
}

/** Deterministic PRNG (mulberry32) so failures reproduce. */
function rng(seed: number) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

const LAST_CHARS: string[] = [
  ...Array.from({ length: 0x200 }, (_, i) => String.fromCharCode(i)),
  '߿', 'ࠀ', '€', '�', '￿', '\ud800', '\udfff', '😀',
]
const LENGTHS = [0, 1, 2, 1022, 1023, 1024, 1025, 2047, 2048, 4095, 4096, 65_536]
const asciiPrefix = (n: number, r: () => number) => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(32 + Math.floor(r() * 95)); return flat(s) }

const raw = new TextEncoder()
const rawRecord = { cases: 0, wrong: 0, wrongOutsideBoundary: 0, boundaryRightBy: {} as Record<string, number>, sample: '' }

describe('RUNTIME-1 textToUtf8 over the defect shape space', () => {
  test('every builder x prefix length x last character (single and with a follower) is exact; encodeInto too', () => {
    const r = rng(20261122), dest = new Uint8Array(4 * 70_000)
    for (const n of LENGTHS) {
      const prefix = asciiPrefix(n, r)
      for (const ch of LAST_CHARS) {
        const code = ch.charCodeAt(0)
        // Long prefixes only with the characters around the Latin-1 band (and the multi-unit specials), to keep the run small.
        if (n >= 4095 && ch.length === 1 && code < 0x200 && !(code >= 0x7e && code <= 0x101)) continue
        if (n >= 65_536 && ![0x7f, 0x80, 0xe9, 0xff, 0x100, 0x20ac].includes(code)) continue
        for (const tail of [ch, ch + 'x', ch + ch, 'x' + ch]) {
          const want = reference(prefix + tail)
          for (const [name, build] of Object.entries(BUILDERS)) {
        const s1 = build(prefix, tail)
        const got = textToUtf8(s1)
        if (!equal(got, want)) throw new Error(`textToUtf8 wrong: ${name}, prefix ${n}, tail ${JSON.stringify(tail)}`)
        expect(got.byteOffset).toBe(0); if (got.buffer.byteLength !== got.length) throw new Error('textToUtf8 result does not own its buffer')
        const s2 = build(prefix, tail), { read, written } = utf8Encoder.encodeInto(s2, dest)
        if (read !== s2.length || !equal(dest.subarray(0, written), want)) throw new Error(`encodeInto wrong: ${name}, prefix ${n}, tail ${JSON.stringify(tail)}`)
        if (!equal(utf8Encoder.encode(build(prefix, tail)), want)) throw new Error(`utf8Encoder.encode wrong: ${name}`)
        // Record (never fail) the raw API on a fresh string of the same shape.
        const s3 = build(prefix, tail), ok = equal(raw.encode(s3), want), predicted = inBoundary(name, s3)
        rawRecord.cases++
        if (!ok) { rawRecord.wrong++; if (!predicted) rawRecord.wrongOutsideBoundary++; rawRecord.sample ||= `${name}, ${n} ASCII + ${JSON.stringify(tail)}` }
        else if (predicted) rawRecord.boundaryRightBy[name] = (rawRecord.boundaryRightBy[name] ?? 0) + 1
          }
        }
      }
    }
  }, 300_000)

  test('random mixed text through random builders (20,000 cases): helper exact', () => {
    const r = rng(7), pools = [() => String.fromCharCode(32 + Math.floor(r() * 95)), () => String.fromCharCode(0x80 + Math.floor(r() * 0x80)), () => String.fromCharCode(0x100 + Math.floor(r() * 0xd700)), () => '🌍', () => String.fromCharCode(0xd800 + Math.floor(r() * 0x800))]
    const names = Object.keys(BUILDERS)
    for (let i = 0; i < 20_000; i++) {
      const n = r() < 0.5 ? 1000 + Math.floor(r() * 100) : Math.floor(r() * 3000)
      const asciiOnly = r() < 0.7
      let p = ''; for (let k = 0; k < n; k++) p += asciiOnly ? pools[0]!() : pools[Math.floor(r() * pools.length)]!()
      let t = ''; const tn = 1 + Math.floor(r() * 3); for (let k = 0; k < tn; k++) t += pools[Math.floor(r() * pools.length)]!()
      p = flat(p); t = flat(t)
      const name = names[Math.floor(r() * names.length)]!, want = reference(p + t)
      if (!equal(textToUtf8(BUILDERS[name]!(p, t)), want)) throw new Error(`random case ${i} wrong (${name})`)
    }
  }, 120_000)

  test('a long text (1,000,000 ASCII + é, as a rope) and the empty string', () => {
    const s = 'x'.repeat(1_000_000) + 'é', b = textToUtf8(s)
    expect(b.length).toBe(1_000_002); expect(b[b.length - 2]).toBe(0xc3); expect(b[b.length - 1]).toBe(0xa9)
    expect(textToUtf8('').length).toBe(0); expect(utf8Encoder.encode().length).toBe(0); expect(utf8Encoder.encoding).toBe('utf-8')
  })

  test('the result is a plain Uint8Array with its own buffer, like TextEncoder.encode', () => {
    for (const s of ['', 'a', 'San José Plant', 'x'.repeat(10_000) + '°']) {
      const b = textToUtf8(s)
      expect(Object.getPrototypeOf(b)).toBe(Uint8Array.prototype)
      expect(b.byteOffset).toBe(0); expect(b.buffer.byteLength).toBe(b.length)
    }
  })

  test('record: raw TextEncoder.encode on this runtime (never fails)', () => {
    const misbehaves = rawRecord.wrong > 0
    console.log(`[RUNTIME-1] bun ${Bun.version}: raw TextEncoder.encode ${misbehaves ? 'MISBEHAVES' : 'is correct'}: ${rawRecord.wrong} wrong of ${rawRecord.cases} cases` +
      (misbehaves ? `; outside the documented boundary: ${rawRecord.wrongOutsideBoundary}; in-boundary cases that were right, by builder: ${JSON.stringify(rawRecord.boundaryRightBy)}; e.g. ${rawRecord.sample}` : ''))
    expect(rawRecord.cases).toBeGreaterThan(0)
  })
})
