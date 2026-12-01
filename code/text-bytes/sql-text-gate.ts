/**
 * RUNTIME-2: no ill-formed UTF-16 text (a lone surrogate, U+D800..U+DFFF without its partner) ever reaches PostgreSQL, a
 * stored or fingerprinted byte sequence, or a calculation engine.
 *
 * Why: such text cannot be stored as written. On the pinned Bun 1.3.12, `Buffer.byteLength` counts a lone surrogate as 2
 * bytes although `Buffer.from` writes 3 (EF BF BD), so `pg` (and `postgres`) declare a text parameter one byte too short per
 * lone surrogate: PostgreSQL then silently loses the parameter's last byte(s), or refuses invalid UTF-8; a SQL text holding
 * one loses its last byte. On a fixed runtime the character is silently replaced by U+FFFD. Either way the stored text
 * would not be the text received, so it is refused before anything is sent.
 *
 * `assertWellFormedSql` runs in `hosted.ts`'s single query function, before every statement any caller sends. It checks
 * the SQL text and every string a parameter carries the way `pg` serialises it: strings, array elements, and every key
 * and value of a JSON object (after `toJSON`). Bytes (`Uint8Array`), numbers, booleans, null and dates pass through.
 * A refusal throws `IllFormedTextError` (no text of the value in the message) and records it in the request's scope, so
 * the HTTP layer answers 400 with `NOT_STORABLE_TEXT_SENTENCE` whatever a route's own error handling did with it.
 */
import { AsyncLocalStorage } from 'node:async_hooks'

/** The plain sentence a request whose text cannot be stored is answered with (HTTP 400). */
export const NOT_STORABLE_TEXT_SENTENCE = 'The text contains a character that cannot be stored. Nothing was saved.'
export const NOT_STORABLE_TEXT_CODE = 'text_not_storable'

export class IllFormedTextError extends Error {
  readonly code = NOT_STORABLE_TEXT_CODE
  /** Where the text was found, e.g. "SQL text", "parameter 2", "parameter 2 .records[0].note" (never the text itself). */
  readonly where: string
  constructor(where: string) {
    super('Text with a lone surrogate cannot be stored.')
    this.name = 'IllFormedTextError'
    this.where = where
  }
}

const nativeIsWellFormed = (String.prototype as { isWellFormed?: () => boolean }).isWellFormed
/** True when `text` has no lone surrogate. Uses `String.prototype.isWellFormed` (present on Bun 1.3.12), else a scan. */
export function isWellFormedText(text: string): boolean {
  if (nativeIsWellFormed) return nativeIsWellFormed.call(text)
  return scanWellFormed(text)
}
/** The fallback scan (also the reference the tests compare `isWellFormed` against). */
export function scanWellFormed(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const unit = text.charCodeAt(i)
    if (unit < 0xd800 || unit > 0xdfff) continue
    if (unit > 0xdbff) return false
    const next = text.charCodeAt(i + 1)
    if (!(next >= 0xdc00 && next <= 0xdfff)) return false
    i++
  }
  return true
}

/**
 * The path of the first ill-formed string inside `value` ('' for the value itself), or null when every string is
 * well formed. Walks strings, arrays, plain and class objects (own enumerable keys and values, after `toJSON`) and
 * the values of Maps and Sets; skips bytes, numbers, booleans, bigint, null, undefined, functions and symbols.
 */
export function illFormedTextPath(value: unknown, path = '', seen = new WeakSet<object>()): string | null {
  if (typeof value === 'string') return isWellFormedText(value) ? null : path
  if (value === null || typeof value !== 'object') return null
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer || value instanceof Date) return null
  if (seen.has(value)) return null
  seen.add(value)
  const withJson = value as { toJSON?: unknown }
  if (typeof withJson.toJSON === 'function') {
    const json = (withJson.toJSON as () => unknown).call(value)
    if (json !== value) return illFormedTextPath(json, path, seen)
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) { const found = illFormedTextPath(value[i], `${path}[${i}]`, seen); if (found !== null) return found }
    return null
  }
  if (value instanceof Map) {
    for (const [key, item] of value) { const found = illFormedTextPath(key, `${path}<key>`, seen) ?? illFormedTextPath(item, `${path}<value>`, seen); if (found !== null) return found }
    return null
  }
  if (value instanceof Set) {
    for (const item of value) { const found = illFormedTextPath(item, `${path}<item>`, seen); if (found !== null) return found }
    return null
  }
  for (const key of Object.keys(value)) {
    if (!isWellFormedText(key)) return `${path}.<key>`
    const found = illFormedTextPath((value as Record<string, unknown>)[key], `${path}.${/^[A-Za-z_$][\w$]*$/.test(key) ? key : '<key>'}`, seen)
    if (found !== null) return found
  }
  return null
}

/** Per-request record of a refusal, read by the HTTP layer after the request's routes ran. */
export interface TextRefusalScope { refused: boolean; where: string | null }
const scopes = new AsyncLocalStorage<TextRefusalScope>()
/** Runs `operation` with a fresh refusal scope and returns its result and the scope. */
export async function withTextRefusalScope<T>(operation: () => Promise<T>): Promise<{ scope: TextRefusalScope; result: PromiseSettledResult<T> }> {
  const scope: TextRefusalScope = { refused: false, where: null }
  const result = await scopes.run(scope, async () => { try { return { status: 'fulfilled' as const, value: await operation() } } catch (reason) { return { status: 'rejected' as const, reason } } })
  return { scope, result }
}
/** Throws (and records in the current request's scope) when a refusal is due. */
export function refuseIllFormedText(where: string): never {
  const scope = scopes.getStore()
  if (scope && !scope.refused) { scope.refused = true; scope.where = where }
  throw new IllFormedTextError(where)
}

/** Refuses a SQL text or any parameter string that is not well-formed UTF-16, before anything is sent. */
export function assertWellFormedSql(statement: string, params: readonly unknown[] = []): void {
  if (typeof statement !== 'string' || !isWellFormedText(statement)) refuseIllFormedText('SQL text')
  for (let i = 0; i < params.length; i++) {
    const found = illFormedTextPath(params[i])
    if (found !== null) refuseIllFormedText(`parameter ${i + 1}${found}`)
  }
}

/** Refuses ill-formed text before it is stored, fingerprinted or sent to an engine (`what` names the place, not the text). */
export function assertStorableText(value: unknown, what: string): void {
  const found = illFormedTextPath(value)
  if (found !== null) refuseIllFormedText(`${what}${found}`)
}

/**
 * `JSON.stringify` (ES2019, measured on Bun 1.3.12 and 1.4.4) writes a lone surrogate as the escape `\udXXX` and a
 * surrogate pair as the character itself; a literal backslash in the text is written `\\`. So JSON text produced by
 * `JSON.stringify` carries a lone surrogate exactly when it has a `\ud800`-`\udfff` escape preceded by an even number
 * of backslashes. One linear scan of the encoded text, for payloads too large to walk cheaply (engine input).
 */
/** True when `json` has an unescaped `\uD800`-`\uDFFF` escape (a backslash-u preceded by an even number of backslashes). */
function hasSurrogateEscape(json: string): boolean {
  // indexOf, not a regular expression: a look-behind pattern took about 0.8 s per 16 MiB on Bun 1.3.12; this takes ms.
  for (let i = json.indexOf('\\u'); i !== -1; i = json.indexOf('\\u', i + 1)) {
    const c = json.charCodeAt(i + 2) | 0x20, d = json.charCodeAt(i + 3) | 0x20
    if (c !== 0x64 || !((d >= 0x38 && d <= 0x39) || (d >= 0x61 && d <= 0x66))) continue
    let k = i - 1, slashes = 0
    while (k >= 0 && json.charCodeAt(k) === 0x5c) { slashes++; k-- }
    if (slashes % 2 === 0) return true
  }
  return false
}
export function jsonTextHasLoneSurrogate(json: string): boolean {
  if (!isWellFormedText(json)) return true
  if (!hasSurrogateEscape(json)) return false
  // An escaped pair (😀) is well formed: decide exactly by parsing only when an escape was seen.
  return illFormedTextPath(JSON.parse(json)) !== null
}
/** Refuses JSON text (from `JSON.stringify`) whose value holds a lone surrogate, before it is sent to an engine. */
export function assertWellFormedJsonText(json: string, what: string): void {
  if (jsonTextHasLoneSurrogate(json)) refuseIllFormedText(what)
}
