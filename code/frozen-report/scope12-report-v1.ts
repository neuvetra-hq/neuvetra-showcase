/**
 * The frozen contract of Scope 1 and 2 report profile `neuvetra.scope12-report.v1` (S12-2, the reader; the writer follows
 * in S12-3). Once a v1 document may exist (the first prepare in S12-3), never edit this file: change the document through a
 * later profile. `scope12-report-v1.test.ts` pins this file's SHA-256 and opens the committed fixture.
 *
 * One document per company and reporting period, covering Scope 1, Scope 2 location-based and Scope 2 market-based (CEO
 * decision D1). The stored text is the canonical JSON of the document: keys sorted by UTF-16 code unit at every level,
 * strings and numbers as `JSON.stringify` writes them, no whitespace (`scope12CanonicalJson`). For the value types a
 * document holds (strings, booleans, null, safe integers) this is RFC 8785 (JCS).
 *
 * Self-contained, browser-safe and synchronous (no import, not even from live modules): it checks structure and internal
 * consistency only, never live wording, the live method catalog or a live decoder. It recomputes from the document alone:
 * - every embedded activity's SHA-256 against `activitySha256` (0027 `payload_sha256`: SHA-256 of the UTF-8 bytes of the
 *   canonical JSON of the decoded activity) and the setup payload's SHA-256 against `setup.payloadSha256` (0023, same rule);
 * - each row against its own activity (source, site, period, quantity, quality, estimate basis, evidence in order);
 * - each row's figure, method run, subtotal flags and the engines' aggregates: membership by result hash, each subtotal the
 *   exact decimal sum of its included unrounded totals, displays rounded once half-even to 4 places (the engines' rule);
 * - each row's period result against the report period: `periodRule` must be `whole-record-inside`, the only rule v1 knows
 *   (QA M4, R1);
 * - the results counts, the estimated and unknown-quality record counts and every open issue derivable from the document
 *   (QA S4; counted possible duplicates and failed release checks are taken as stated, for the offline verifier);
 * - the assertion against the results (subtotals in kg and in t, the memo items, the label's release rule), the inputs
 *   against the records and evidence, the evidence files against every row, the ledger against the records, and the
 *   change log's "after" side against the document itself.
 * Open on purpose (never pinned here): wording (criteria, statement, label, completeness, coverage, warnings), hold-reason
 * and note codes (opaque strings; only under `bf11-ledger` are the ledger's own `instrument_<n>_<code>` notes read, against
 * the ledger block, and their details stay opaque), method IDs, register
 * names, record kinds, the number of factors, the `duplicatePolicy`, `duplicateKey` and `engineInputProfile` identifiers, open-issue codes
 * (a pattern, not a list), and the keys inside engine results and method descriptions beyond those read here.
 * No calendar-bound limit: no reporting-year range, no period window; revisions are a capacity bound (1 to 10,000).
 * Results-level and row-level keys are exact: a live /results field added later needs these lists updated before the first
 * v1 document, or a later profile after it. S12-2b (BF-01g, 15 Nov 2026) added the server-stated `results.coverage` and
 * `results.completeness` (which must equal the document's `coverage` block and the assertion's completeness) and each row's
 * `inCoverageSet`, recomputed here from the row's activity and the setup payload (rule (a),
 * CEO ruling of 14 Nov 2026), only under `coverageRule` `bf13b` with `boundaryRule` `collectionBoundaryHold`.
 * M5 (15 Nov 2026, after BF-11 / PR #81): the `ledger` block holds BF-11's allocation (`instrumentLedgerAllocation`) whole:
 * one entry per identity key with every claim's own stated values, the claims the ledger could not key, the identity rule and
 * the Unicode version of the runtime that froze it. Under `certificateRule` `bf11-ledger` (the only rule besides
 * `a01-file-count` v1 accepts) the ledger is replayed from the document (`validateScope12LedgerV1`): claim universe, order,
 * identity keys (exactly for ASCII IDs; version-independent invariants otherwise), conflicts, the face-value arithmetic,
 * file-identity conflicts, outcomes against codes, the rows' notes, and no counted market-based figure for a held claim.
 */
export const SCOPE12_REPORT_PROFILE_V1 = 'neuvetra.scope12-report.v1' as const
/** The live results profile a v1 document embeds (the collection-results.v2 response, withdrawn rows counted, not listed). */
export const SCOPE12_REPORT_RESULTS_PROFILE_V1 = 'neuvetra.collection-results.v2' as const
/** The certificate rule of schema 31 and below (A-01's file count): the only counting rule with no ledger block. */
export const SCOPE12_CERTIFICATE_RULE_A01 = 'a01-file-count' as const
/** BF-11's certificate and contract ledger (schema 32 and above): the only other certificate rule v1 knows (replayed here). */
export const SCOPE12_CERTIFICATE_RULE_BF11 = 'bf11-ledger' as const
/**
 * The identity rule of a `bf11-ledger` block: `instrumentIdentityText` (collection-engine-input.ts), steps 1-5 of its JSDoc
 * (NFKC; delete Default_Ignorable_Code_Point, Cf and U+2800; Pd and U+2212 to "-"; ECMAScript white space trimmed and
 * collapsed; full upper case, not locale-tailored). M-1 (QA of PR #98): the steps use two different character databases,
 * both recorded in the block. Steps 1 (NFKC, `String.prototype.normalize`) and 5 (upper case, `toLocaleUpperCase('en-US')`)
 * use ICU's: `normalizationUnicodeVersion` (`process.versions.unicode`). Steps 2 (`\p{Default_Ignorable_Code_Point}`,
 * `\p{Cf}`) and 3 (`\p{Pd}`) use the JavaScript engine's regular-expression property tables: `propertyUnicodeVersion`
 * (found by fingerprinting those tables at prepare time). Step 4 uses only its own explicit list (no table). Bun 1.3.12:
 * ICU 15.1, property tables 17.0; Bun 1.4.4: 17.0 and 17.0.
 */
export const SCOPE12_LEDGER_IDENTITY_RULE_V1 = 'bf11-identity-text-v1' as const
/** The ledger's hold codes under `bf11-ledger` (a claim carrying one is "held"); `evidence_missing` is its fact code. */
export const SCOPE12_LEDGER_HOLD_CODES = ['identity_required', 'identity_conflict', 'evidence_identity_conflict', 'face_value_exceeded'] as const
/** Every code of the ledger's notes (`instrument_<n>_<code>`): only BF-11's ledger writes them (never A-01's file count). */
export const SCOPE12_LEDGER_CODES = [...SCOPE12_LEDGER_HOLD_CODES, 'evidence_missing'] as const
/** A-01's own per-instrument note: written only under `a01-file-count` (BF-11's ledger replaces it). */
export const SCOPE12_A01_ONLY_CODES = ['evidence_shared'] as const
/**
 * The software entry points pinned in `methods.software`, in the order of the CSV's `# Software:` line:
 * [document key, change-log name, CSV label]. Registers follow them.
 * M5 (15 Nov 2026): BF-34 (PR #95) added the Scope 2 subtotal entry point `scope2_aggregate.py` (a transport wrapper pinned
 * by REVIEWED_SCOPE2_AGGREGATE_SHA256; any byte change is a re-review and a new pin). This was the last planned re-pin of v1
 * before S12-3 writes the first document; after that, a new entry point needs a new profile.
 */
export const SCOPE12_SOFTWARE_ENTRY_POINTS = [
  ['scope1EngineSha256', 'scope1_engine', 'Scope 1 engine'],
  ['scope2EngineSha256', 'scope2_engine', 'Scope 2 engine'],
  ['batchSha256', 'scope12_batch', 'batch'],
  ['scope2AggregateSha256', 'scope2_aggregate', 'Scope 2 aggregate'],
] as const
export const SCOPE12_COUNTING_RULE_KEYS = ['duplicatePolicy', 'duplicateKey', 'certificateRule', 'periodRule', 'boundaryRule', 'coverageRule', 'engineInputProfile'] as const
/** The bases an open issue names (`all`: not tied to one basis, for example an unreleased method). */
export const SCOPE12_ISSUE_BASES = ['scope1', 'scope2_location', 'scope2_market', 'all'] as const
export type Scope12IssueBasis = typeof SCOPE12_ISSUE_BASES[number]

export interface Scope12Total { unrounded: string; display: string; unit: 'kg CO2e'; rounding: string }
export interface Scope12OpenIssue { basis: Scope12IssueBasis; code: string; count: number }
export type Scope12CountingRules = Record<typeof SCOPE12_COUNTING_RULE_KEYS[number], string>
export interface Scope12ReportAssertionV1 {
  criteria: string; statement: string
  companyId: string; legalName: string; tradingName: string; consolidationApproach: string
  period: { start: string; endExclusive: string }
  /**
   * Each basis's subtotal; null: no figure, never zero. `kg`: the engine's display string (4 decimals); `tonnesExact`: the
   * same figure in t with the decimal point moved three places, nothing rounded (`scope12ExactTonnes`, as Scope 3 does);
   * `tonnes2dp`: half-even to 2 decimals of a tonne from the unrounded kg, the live screen's headline (`scope12PrintedTonnes`).
   * The two can differ: 5014.99996 kg displays as 5015.0000 kg, 5.0150000 t exact, 5.01 t to 2 decimals (CEO ruling 1, 15 Nov 2026).
   */
  totals: Record<'scope1' | 'scope2LocationBased' | 'scope2MarketBased', { kg: string; tonnesExact: string; tonnes2dp: string } | null>
  completeness: { scope1: string; scope2Location: string; scope2Market: string }
  reportedOutsideScopes: Array<{ gas: string; massKg: string; treatment: string }>
  estimatedRecords: number; unknownQualityRecords: number
  /** Whether every method behind a figure is released (the label's rule; the label's wording stays open). */
  allMethodsReleased: boolean
  preparedBy: string; preparedAt: string; environment: string; label: string
}
export interface Scope12ReportRecordV1 {
  recordId: string; versionId: string; revision: number; firstSavedAt: string; versionSavedAt: string; correctionReason: string | null
  activitySha256: string
  /** The decoded activity of this version, exactly as 0027 hashed it. */
  activity: Record<string, unknown> & { kind: string; sourceId: string; locationId: string; state: string; evidenceIds: string[]; payload: Record<string, unknown> }
}
export interface Scope12EvidenceFileV1 { id: string; originalName: string; mediaType: string; byteLength: number; sha256: string; status: 'clean' | 'pending' | 'error' | 'rejected'; statusEventId: string; statusEventSeq: number; statusAt: string }
/**
 * One claim on the certificate ledger: instrument `instrument` (1-based, as in the `instrument_<n>_` notes) of record version
 * `versionId`, with what that instrument states, exactly as stored in the record's activity (a conflict group keeps each
 * claim's own values): type, ID as typed, registry, face MWh, vintage, technology, rate, and MWh as entered (any text).
 * `consumedMwh`: the MWh it drew from the face value (exact decimal; "0" when not granted or unreadable; null for a supplier
 * rate, which has no face value). `outcome` "held" exactly when a hold code is among `codes` (every ledger code on it, in
 * note order, without detail).
 */
export interface Scope12LedgerClaimV1 {
  recordId: string; versionId: string; instrument: number
  type: string; instrumentId: string | null; registry: string | null; faceMwh: string | null; vintageYear: number; generationTechnology: string
  rateLbPerMwh: { co2: string; ch4: string | null; n2o: string | null } | null
  mwh: string; consumedMwh: string | null; outcome: 'granted' | 'held'; codes: string[]
}
/**
 * One identity key (the normalised ID). `conflict`: the claims disagree on what must agree (every claim held). `rate`: every
 * claim is a supplier rate. `faceMwh`/`allocatedMwh`/`remainingMwh`: exact decimals for a certificate or contract group
 * without conflict (allocated = the sum of the claims' `consumedMwh`, remaining = face - allocated); null for a conflict or
 * rate group. Claims in ledger order: the record's `firstSavedAt`, then record ID, then `instrument`.
 */
export interface Scope12LedgerEntryV1 { identityKey: string; conflict: boolean; rate: boolean; faceMwh: string | null; allocatedMwh: string | null; remainingMwh: string | null; claims: Scope12LedgerClaimV1[] }
/**
 * The ledger block (`certificateRule` `bf11-ledger`): entries in ascending `identityKey` order (UTF-16 code units, as the
 * canonical JSON sorts keys), the claims the ledger could not key (`identity_required`) in ledger order, the identity rule and
 * the Unicode version (`major.minor`) of the runtime that computed the keys.
 */
export interface Scope12LedgerV1 {
  identityRule: string
  /** `major.minor`: ICU's Unicode version, used by steps 1 and 5 (NFKC, upper case). */
  normalizationUnicodeVersion: string
  /** `major.minor`: the regular-expression property tables' Unicode version, used by steps 2 and 3. */
  propertyUnicodeVersion: string
  /** Provenance, as plain text: the runtime's name and version, for example `bun 1.3.12`. */
  runtime: string
  entries: Scope12LedgerEntryV1[]; withoutIdentity: Scope12LedgerClaimV1[]
}
export type Scope12SoftwareV1 = Record<typeof SCOPE12_SOFTWARE_ENTRY_POINTS[number][0], string> & { registerSha256s: Record<string, string> }
export interface Scope12RecordRefV1 { recordId: string; versionId: string; kind: string; sourceId: string }
export interface Scope12RecordEditV1 {
  recordId: string; kind: string; sourceId: string; versionBefore: string; versionAfter: string; revisionBefore: number; revisionAfter: number
  scope1Before: string | null; scope1After: string | null; locationBefore: string | null; locationAfter: string | null; marketBefore: string | null; marketAfter: string | null
}
export interface Scope12ChangeLogV1 {
  basis: 'first_version' | 'previous_approved_version'
  previous: null | { versionId: string; revision: number; reportSha256: string; csvSha256: string; approvedBy: string; approvedAt: string }
  software: Array<{ name: string; before: string | null; after: string | null }>
  methods: { added: string[]; removed: string[] }
  setup: null | { versionBefore: string; versionAfter: string; revisionBefore: number; revisionAfter: number; payloadSha256Before: string; payloadSha256After: string }
  countingRules: Array<{ rule: string; before: string | null; after: string | null }>
  records: { added: Scope12RecordRefV1[]; removed: Scope12RecordRefV1[]; edited: Scope12RecordEditV1[] }
  subtotals: Array<{ basis: 'scope1' | 'scope2_location' | 'scope2_market'; before: string | null; after: string | null }>
  coverage: { added: string[]; removed: string[] }
  evidence: Array<{ evidenceId: string; statusBefore: string | null; statusAfter: string | null }>
  openIssues: null | { before: Scope12OpenIssue[]; after: Scope12OpenIssue[] }
}
/** The embedded results: the collection-results.v2 response (engine results and aggregates whole), withdrawn rows dropped. */
export interface Scope12ReportResultsV1 {
  profile: typeof SCOPE12_REPORT_RESULTS_PROFILE_V1; label: string; syntheticOnly: boolean; environment: string; generatedAt: string; companyId: string
  methods: Array<{ methodVersionId: string; scope: 1 | 2; engineSha256: string; registerSha256: string; releaseStatus: 'released_beta' | 'unreleased_beta'; releaseId: string | null; releaseLabel: string | null }>
  setup: { revision: number; legalName: string; tradingName: string; period: { start: string; endExclusive: string }; boundaryApproach: string; locations: Array<{ id: string; name: string; inclusion: string }> }
  records: Array<{
    recordId: string; versionId: string; revision: number; kind: string; scope: 1 | 2; sourceId: string; locationId: string; locationName: string | null
    period: { start: string; endExclusive: string }; quantity: { value: string; unit: string }; quality: string; estimateBasis: string | null; evidenceCount: number
    evidence: Array<{ id: string; name: string | null; sha256: string | null; status: string }>
    plan: { action: 'calculate' | 'hold'; status: 'excluded' | 'input_needed' | null; reasons: string[]; notes: string[] }
    periodCheck: 'inside' | 'partial' | 'outside'; outcome: 'calculated' | 'held' | 'refused'; refusalCode: string | null
    inSubtotal: { scope1: boolean; scope2LocationBased: boolean; scope2MarketBased: boolean }
    scope1: null | (Record<string, unknown> & { methodVersionId: string; engineSha256: string; registerSha256: string; status: string; total: Scope12Total | null; resultSha256: string })
    scope2: null | (Record<string, unknown> & { methodVersionId: string; engineSha256: string; registerSha256: string; locationBased: { status: string; total: Scope12Total | null } & Record<string, unknown>; marketBased: { status: string; total: Scope12Total | null } & Record<string, unknown>; resultSha256: string })
    activitySha256: string
    /** S12-2b: whether the coverage check counts this record (rule (a)); not "in a total". */
    inCoverageSet: boolean
  }>
  scope1: null | (Record<string, unknown> & { knownSourceSubtotal: Scope12Total; includedResults: string[]; reportedOutsideScopes: Array<{ gas: string; massKg: string; treatment: string }>; resultCount: number; complete: boolean; aggregateSha256: string })
  scope2: null | (Record<string, unknown> & { resultCount: number; locationBasedSubtotal: Scope12Total; locationBasedIncluded: string[]; locationBasedComplete: boolean; marketBasedSubtotal: Scope12Total; marketBasedIncluded: string[]; marketBasedProvisional: string[]; marketBasedComplete: boolean; aggregateSha256: string })
  counts: { records: number; calculated: number; held: number; withdrawn: number; excluded: number; inputNeeded: number; outsidePeriod: number; unavailable: number }
  warnings: string[]
  /** S12-2b: the server-stated coverage and completeness (equal to the document's `coverage` and the assertion's completeness). */
  coverage: Scope12ReportDocumentV1['coverage']
  completeness: Scope12ReportAssertionV1['completeness']
}
export interface Scope12ReportDocumentV1 {
  profile: typeof SCOPE12_REPORT_PROFILE_V1
  companyId: string; periodStart: string; periodEndExclusive: string; revision: number
  assertion: Scope12ReportAssertionV1
  countingRules: Scope12CountingRules
  setup: { versionId: string; revision: number; payloadSha256: string; payload: Record<string, unknown> }
  records: Scope12ReportRecordV1[]
  results: Scope12ReportResultsV1
  methods: { descriptions: Array<Record<string, unknown> & { id: string; engineSha256: string; registerSha256: string }>; software: Scope12SoftwareV1 }
  evidenceFiles: Scope12EvidenceFileV1[]
  ledger: null | Scope12LedgerV1
  coverage: { setupOpen: Array<{ id: string; title: string; detail: string; scopes: Array<1 | 2> }>; gaps: Array<{ id: string; scope: 1 | 2; title: string; detail: string; note: string | null; noteFrom: 'site' | 'source' }>; lines: string[] }
  readiness: { openIssues: Scope12OpenIssue[] }
  changeLog: Scope12ChangeLogV1
  inputs: { setupVersionId: string; recordVersionIds: string[]; evidenceSnapshot: Array<{ evidenceId: string; eventId: string }> }
}

// --- Canonical JSON and SHA-256 (part of the profile; browser-safe and synchronous) ---

/** Canonical JSON: keys sorted by UTF-16 code unit at every level, `JSON.stringify` strings and numbers, no whitespace. */
export function scope12CanonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return `[${value.map(scope12CanonicalJson).join(',')}]`
  return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${scope12CanonicalJson((value as Record<string, unknown>)[key])}`).join(',')}}`
}
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2])
/** SHA-256 (FIPS 180-4) of the UTF-8 bytes of a string, as 64 lowercase hex characters. */
export function scope12Sha256(text: string): string {
  const bytes = new TextEncoder().encode(text), bits = bytes.length * 8
  const padded = new Uint8Array(((bytes.length + 9 + 63) >> 6) << 6)
  padded.set(bytes); padded[bytes.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(padded.length - 8, Math.floor(bits / 0x100000000)); view.setUint32(padded.length - 4, bits >>> 0)
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]), w = new Uint32Array(64)
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n))
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4)
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15]!, b = w[i - 2]!
      w[i] = (w[i - 16]! + (rotr(a, 7) ^ rotr(a, 18) ^ (a >>> 3)) + w[i - 7]! + (rotr(b, 17) ^ rotr(b, 19) ^ (b >>> 10))) >>> 0
    }
    let a = h[0]!, b = h[1]!, c = h[2]!, d = h[3]!, e = h[4]!, f = h[5]!, g = h[6]!, k = h[7]!
    for (let i = 0; i < 64; i++) {
      const t1 = (k + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i]! + w[i]!) >>> 0
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0
      k = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0
    }
    h[0] = (h[0]! + a) >>> 0; h[1] = (h[1]! + b) >>> 0; h[2] = (h[2]! + c) >>> 0; h[3] = (h[3]! + d) >>> 0
    h[4] = (h[4]! + e) >>> 0; h[5] = (h[5]! + f) >>> 0; h[6] = (h[6]! + g) >>> 0; h[7] = (h[7]! + k) >>> 0
  }
  return [...h].map(word => word.toString(16).padStart(8, '0')).join('')
}

// --- Exact decimals (the engines' arithmetic: exact sums, one half-even rounding) ---

const DECIMAL = /^-?(0|[1-9][0-9]*)(\.[0-9]+)?$/
type Dec = { units: bigint; scale: number }
const dec = (text: string): Dec => { const negative = text.startsWith('-'), [whole, fraction = ''] = (negative ? text.slice(1) : text).split('.') as [string, string?]; const units = BigInt(whole + fraction); return { units: negative ? -units : units, scale: fraction.length } }
const rescale = (d: Dec, scale: number) => d.units * 10n ** BigInt(scale - d.scale)
const decSum = (values: readonly Dec[]): Dec => { const scale = Math.max(0, ...values.map(v => v.scale)); return { units: values.reduce((sum, v) => sum + rescale(v, scale), 0n), scale } }
const decEqual = (a: Dec, b: Dec) => { const scale = Math.max(a.scale, b.scale); return rescale(a, scale) === rescale(b, scale) }
/**
 * Half-even to `places` decimals, written with exactly `places` decimals. `negative` is the sign of the TEXT, as Python's
 * `format(Decimal(text).quantize(...), '.Nf')` keeps it: `-0` and `-0.00001` give `-0.0000` (QA M3).
 */
function halfEven(d: Dec, places: number, negative: boolean): string {
  const abs = d.units < 0n ? -d.units : d.units
  let q: bigint
  if (d.scale <= places) q = abs * 10n ** BigInt(places - d.scale)
  else {
    const step = 10n ** BigInt(d.scale - places), rest = abs % step, half = step / 2n
    q = abs / step
    if (rest > half || (rest === half && q % 2n === 1n)) q += 1n
  }
  const digits = q.toString().padStart(places + 1, '0')
  return `${negative ? '-' : ''}${digits.slice(0, digits.length - places)}${places ? `.${digits.slice(digits.length - places)}` : ''}`
}
/** The engines' display string of an exact kg value: half-even to 4 decimals. */
export const scope12DisplayKg = (unrounded: string): string => halfEven(dec(unrounded), 4, unrounded.startsWith('-'))
/** Exact tonnes from the 4-decimal kg display: the decimal point moved three places, every digit and the text's sign kept. */
export function scope12ExactTonnes(displayKg: string): string {
  if (!DECIMAL.test(displayKg)) throw new Error('Not an exact decimal.')
  const negative = displayKg.startsWith('-'), [whole, fraction = ''] = (negative ? displayKg.slice(1) : displayKg).split('.') as [string, string?]
  const scale = fraction.length + 3, digits = BigInt(whole + fraction).toString().padStart(scale + 1, '0')
  return `${negative ? '-' : ''}${digits.slice(0, -scale)}.${digits.slice(-scale)}`
}
/**
 * The printed headline in t CO2e of an unrounded kg string: half-even to 2 decimals of a tonne, no digit grouping (the
 * printed Results report's `kgToTonnes`, whose digits these are). Shared by the v1 writer and this validator.
 */
export function scope12PrintedTonnes(unroundedKg: string): string {
  if (!DECIMAL.test(unroundedKg)) throw new Error('Not an exact decimal.')
  const d = dec(unroundedKg)
  // kg -> t is three places; two decimals of a tonne are 10 kg.
  // kgToTonnes writes a minus sign only when the rounded figure is not zero.
  const t = halfEven({ units: d.units, scale: d.scale + 3 }, 2, false)
  return d.units < 0n && /[1-9]/.test(t) ? `-${t}` : t
}

// --- Validation ---

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const SHA = /^[0-9a-f]{64}$/
const TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
const KG4 = /^-?(0|[1-9][0-9]*)\.[0-9]{4}$/
const RULE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/
const CODE = /^[a-z][a-z0-9_]{2,63}$/
const REGISTER = /^[a-z][a-z0-9_]{0,39}$/
const EVIDENCE_STATES = ['clean', 'pending', 'error', 'rejected'] as const
const ROW_EVIDENCE_STATES = [...EVIDENCE_STATES, 'missing']
function fail(what: string): never { throw new Error(`Invalid Scope 1 and 2 report ${what} (v1).`) }
const obj = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
function keys(value: unknown, expected: readonly string[], what: string): Record<string, unknown> {
  if (!obj(value) || Object.keys(value).sort().join('|') !== [...expected].sort().join('|')) fail(what)
  return value
}
const isInt = (value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number => Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max
const isText = (value: unknown): value is string => typeof value === 'string'
const isFilled = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''
const isUuid = (value: unknown): value is string => typeof value === 'string' && UUID.test(value)
/** A setup location ID as saved: 0023 stores the payload as sent and compares IDs case-insensitively (QA S2). */
const isLocationId = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
const isSha = (value: unknown): value is string => typeof value === 'string' && SHA.test(value)
const isTime = (value: unknown): value is string => typeof value === 'string' && TIME.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString() === value
const isDate = (value: unknown): value is string => typeof value === 'string' && DATE.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) && new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value
const isDecimal = (value: unknown): value is string => typeof value === 'string' && DECIMAL.test(value)
const textList = (value: unknown): value is string[] => Array.isArray(value) && value.every(isText)
const same = (a: unknown, b: unknown) => scope12CanonicalJson(a) === scope12CanonicalJson(b)
const sortedUnique = (list: readonly string[]) => list.every((item, i) => i === 0 || list[i - 1]! < item)
const period = (value: unknown, what: string) => { const p = keys(value, ['start', 'endExclusive'], what); if (!isDate(p.start) || !isDate(p.endExclusive) || p.start >= p.endExclusive) fail(what); return p as { start: string; endExclusive: string } }
function total(value: unknown, what: string): Scope12Total | null {
  if (value === null) return null
  const t = keys(value, ['unrounded', 'display', 'unit', 'rounding'], what)
  if (!isDecimal(t.unrounded) || !isText(t.display) || !KG4.test(t.display) || t.unit !== 'kg CO2e' || !isFilled(t.rounding) || scope12DisplayKg(t.unrounded) !== t.display) fail(what)
  return t as unknown as Scope12Total
}
const issueList = (value: unknown, what: string): Scope12OpenIssue[] => {
  if (!Array.isArray(value) || value.length > 200) fail(what)
  const list = value.map(item => { const i = keys(item, ['basis', 'code', 'count'], what); if (!(SCOPE12_ISSUE_BASES as readonly unknown[]).includes(i.basis) || !isText(i.code) || !CODE.test(i.code) || !isInt(i.count, 1)) fail(what); return i as unknown as Scope12OpenIssue })
  if (!sortedUnique(list.map(i => `${i.basis}|${i.code}`))) fail(what)
  return list
}

/** The method run of an engine result: its version, engine and register, matched to exactly one listed method of its scope. */
function engineResult(value: unknown, scope: 1 | 2, runs: Map<string, { scope: number }>, used: Set<string>, what: string) {
  if (!obj(value) || !isFilled(value.methodVersionId) || !isSha(value.engineSha256) || !isSha(value.registerSha256) || !isSha(value.resultSha256) || !isSha(value.inputSha256) || !isFilled(value.status) || !isFilled(value.gwpSetId)) fail(what)
  const key = `${value.methodVersionId}\u0000${value.engineSha256}\u0000${value.registerSha256}`
  if (runs.get(key)?.scope !== scope) fail(`${what} method`)
  used.add(key)
  if (scope === 1) total(value.total, what)
  else for (const basis of ['locationBased', 'marketBased'] as const) { const b = value[basis]; if (!obj(b) || !isFilled(b.status)) fail(what); total(b.total, what) }
}

/** One engine aggregate list against the rows flagged in it: the same multiset of result hashes, sorted. */
function membership(list: unknown, flagged: readonly string[], what: string) {
  if (!textList(list) || !list.every(isSha) || list.some((item, i) => i > 0 && list[i - 1]! > item)) fail(what)
  if ([...flagged].sort().join() !== list.join()) fail(what)
}
/** A subtotal against the rows in it: the exact sum of their unrounded totals, displayed half-even to 4 places. */
function subtotal(value: unknown, parts: ReadonlyArray<Scope12Total | null>, what: string) {
  const t = total(value, what)!
  if (!t || parts.some(part => part === null)) fail(what)
  if (!decEqual(dec(t.unrounded), decSum(parts.map(part => dec(part!.unrounded))))) fail(what)
  return t
}

/**
 * S12-2b: rule (a) of the coverage set (CEO ruling of 14 Nov 2026), frozen here as v1 replays it (`outsideCoverageSet` in
 * scope12-coverage.ts with `collectionBoundaryHold` in collection-engine-input.ts, the context built from the setup payload
 * as `readCollectionContext` builds it). A record is outside when it is withdrawn, when it is a refrigerant record whose
 * payload has `terms` and says `insideBoundary: false`, or when setup excludes it: its site excluded; or its site included,
 * with an entity, that entity excluded; or (operational or financial control) that entity's control `none`. Any earlier
 * input-needed hold (site not found or undecided, no entity field, entity unresolved or undecided, another approach) keeps it in.
 */
export function scope12OutsideCoverageSetV1(activity: Record<string, unknown>, setup: Record<string, unknown>): boolean {
  if (activity.state === 'withdrawn') return true
  const payload = activity.payload
  if (activity.kind === 'fugitive' && obj(payload) && 'terms' in payload && payload.insideBoundary === false) return true
  const location = (Array.isArray(setup.locations) ? setup.locations : []).find(item => obj(item) && item.id === activity.locationId) as Record<string, unknown> | undefined
  if (!location || location.inclusion === 'excluded' || location.inclusion !== 'included' || location.entityId === undefined) return location?.inclusion === 'excluded'
  const entityId = location.entityId
  const entity = entityId === null ? null : (Array.isArray(setup.entities) ? setup.entities : []).find(item => obj(item) && item.id === entityId) as Record<string, unknown> | undefined ?? null
  if (entityId !== null) {
    if (!entity || entity.id !== entityId) return false
    if (entity.inclusion === 'excluded') return true
    if (entity.inclusion !== 'included') return false
  }
  const approach = obj(setup.boundary) ? setup.boundary.approach : undefined
  if (approach !== 'operational_control' && approach !== 'financial_control') return false
  return entityId !== null && entity!.control === 'none'
}

function validateResults(value: unknown, companyId: string, rowsWhat = 'results'): Scope12ReportResultsV1 {
  const r = keys(value, ['profile', 'label', 'syntheticOnly', 'environment', 'generatedAt', 'companyId', 'methods', 'setup', 'records', 'scope1', 'scope2', 'counts', 'warnings', 'coverage', 'completeness'], rowsWhat)
  if (r.profile !== SCOPE12_REPORT_RESULTS_PROFILE_V1 || r.companyId !== companyId || !isFilled(r.label) || typeof r.syntheticOnly !== 'boolean' || !isFilled(r.environment) || !isTime(r.generatedAt) || !textList(r.warnings)) fail(rowsWhat)
  const s = keys(r.setup, ['revision', 'legalName', 'tradingName', 'period', 'boundaryApproach', 'locations'], 'results setup')
  if (!isInt(s.revision, 1) || !isText(s.legalName) || !isText(s.tradingName) || !isFilled(s.boundaryApproach) || !Array.isArray(s.locations)) fail('results setup')
  period(s.period, 'results setup')
  for (const location of s.locations as unknown[]) { const l = keys(location, ['id', 'name', 'inclusion'], 'results setup'); if (!isLocationId(l.id) || !isText(l.name) || !isFilled(l.inclusion)) fail('results setup') }
  if (!Array.isArray(r.methods)) fail('results methods')
  const runs = new Map<string, { scope: number }>()
  for (const m of r.methods as unknown[]) {
    const x = keys(m, ['methodVersionId', 'scope', 'engineSha256', 'registerSha256', 'releaseStatus', 'releaseId', 'releaseLabel'], 'results methods')
    if (!isFilled(x.methodVersionId) || (x.scope !== 1 && x.scope !== 2) || !isSha(x.engineSha256) || !isSha(x.registerSha256)) fail('results methods')
    if (!(x.releaseStatus === 'released_beta' ? isUuid(x.releaseId) && isFilled(x.releaseLabel) : x.releaseStatus === 'unreleased_beta' && x.releaseId === null && x.releaseLabel === null)) fail('results methods')
    const key = `${x.methodVersionId}\u0000${x.engineSha256}\u0000${x.registerSha256}`
    if (runs.has(key)) fail('results methods')
    runs.set(key, { scope: x.scope })
  }
  if (!Array.isArray(r.records)) fail(rowsWhat)
  const used = new Set<string>()
  const ROW_KEYS = ['recordId', 'versionId', 'revision', 'kind', 'scope', 'sourceId', 'locationId', 'locationName', 'period', 'quantity', 'quality', 'estimateBasis', 'evidenceCount', 'evidence', 'plan', 'periodCheck', 'outcome', 'refusalCode', 'inSubtotal', 'scope1', 'scope2', 'activitySha256', 'inCoverageSet']
  const recordIds = new Set<string>()
  for (const raw of r.records as unknown[]) {
    const row = keys(raw, ROW_KEYS, 'results row')
    const name = `results row ${isText(row.recordId) ? row.recordId : '?'}`
    if (!isUuid(row.recordId) || recordIds.has(row.recordId) || !isUuid(row.versionId) || !isInt(row.revision, 1) || !isFilled(row.kind) || (row.scope !== 1 && row.scope !== 2) || !isText(row.sourceId) || !isLocationId(row.locationId)
      || !(row.locationName === null || isText(row.locationName)) || !isText(row.quality) || !(row.estimateBasis === null || isText(row.estimateBasis)) || !isSha(row.activitySha256) || typeof row.inCoverageSet !== 'boolean') fail(name)
    recordIds.add(row.recordId)
    period(row.period, name)
    const q = keys(row.quantity, ['value', 'unit'], name)
    if (!isText(q.value) || !isText(q.unit)) fail(name)
    if (!Array.isArray(row.evidence) || row.evidenceCount !== row.evidence.length) fail(name)
    for (const file of row.evidence as unknown[]) {
      const f = keys(file, ['id', 'name', 'sha256', 'status'], name)
      if (!isUuid(f.id) || !(f.name === null || isText(f.name)) || !(f.sha256 === null || isSha(f.sha256)) || !ROW_EVIDENCE_STATES.includes(f.status as string)) fail(name)
    }
    if (new Set((row.evidence as Array<{ id: string }>).map(f => f.id)).size !== (row.evidence as unknown[]).length) fail(name)
    // Withdrawn records are counted, not listed (CEO decision D4); a v1 document never freezes a row that could not be calculated.
    const plan = keys(row.plan, ['action', 'status', 'reasons', 'notes'], name)
    if ((plan.action !== 'calculate' && plan.action !== 'hold') || ![null, 'excluded', 'input_needed'].includes(plan.status as string | null) || !textList(plan.reasons) || !textList(plan.notes)) fail(name)
    if (!['inside', 'partial', 'outside'].includes(row.periodCheck as string) || !['calculated', 'held', 'refused'].includes(row.outcome as string)) fail(name)
    if (row.outcome === 'refused' ? !isFilled(row.refusalCode) : row.refusalCode !== null) fail(name)
    // Sent to an engine only when the plan calculates and the record is wholly inside the period.
    if (row.outcome !== 'held' && (plan.action !== 'calculate' || row.periodCheck !== 'inside')) fail(name)
    const calculated = row.outcome === 'calculated'
    if (calculated ? (row.scope === 1 ? row.scope1 === null || row.scope2 !== null : row.scope2 === null || row.scope1 !== null) : row.scope1 !== null || row.scope2 !== null) fail(name)
    if (row.scope1 !== null) engineResult(row.scope1, 1, runs, used, name)
    if (row.scope2 !== null) engineResult(row.scope2, 2, runs, used, name)
    const flags = keys(row.inSubtotal, ['scope1', 'scope2LocationBased', 'scope2MarketBased'], name)
    if (typeof flags.scope1 !== 'boolean' || typeof flags.scope2LocationBased !== 'boolean' || typeof flags.scope2MarketBased !== 'boolean') fail(name)
    if ((flags.scope1 && row.scope1 === null) || ((flags.scope2LocationBased || flags.scope2MarketBased) && row.scope2 === null)) fail(name)
  }
  // Every listed method produced a figure here (no orphan run).
  if (used.size !== runs.size) fail('results methods')
  const rows = r.records as Scope12ReportResultsV1['records']
  const s1Rows = rows.filter(row => row.scope1 !== null), s2Rows = rows.filter(row => row.scope2 !== null)
  // An aggregate exists exactly when its scope has results: a missing one is a subtotal that could not be verified.
  if ((r.scope1 === null) !== (s1Rows.length === 0)) fail('results Scope 1 aggregate')
  if (r.scope1 !== null) {
    const a = r.scope1
    if (!obj(a) || !isInt(a.resultCount, 1) || a.resultCount !== s1Rows.length || typeof a.complete !== 'boolean' || !isSha(a.aggregateSha256) || !Array.isArray(a.reportedOutsideScopes)) fail('results Scope 1 aggregate')
    for (const item of a.reportedOutsideScopes as unknown[]) { const m = keys(item, ['gas', 'massKg', 'treatment'], 'results Scope 1 aggregate'); if (!isFilled(m.gas) || !isDecimal(m.massKg) || !isFilled(m.treatment)) fail('results Scope 1 aggregate') }
    const flagged = s1Rows.filter(row => row.inSubtotal.scope1)
    membership(a.includedResults, flagged.map(row => row.scope1!.resultSha256), 'results Scope 1 aggregate')
    subtotal(a.knownSourceSubtotal, flagged.map(row => row.scope1!.total), 'results Scope 1 subtotal')
  }
  if ((r.scope2 === null) !== (s2Rows.length === 0)) fail('results Scope 2 aggregate')
  if (r.scope2 !== null) {
    const a = r.scope2
    if (!obj(a) || !isInt(a.resultCount, 1) || a.resultCount !== s2Rows.length || typeof a.locationBasedComplete !== 'boolean' || typeof a.marketBasedComplete !== 'boolean' || !isSha(a.aggregateSha256)) fail('results Scope 2 aggregate')
    const location = s2Rows.filter(row => row.inSubtotal.scope2LocationBased), market = s2Rows.filter(row => row.inSubtotal.scope2MarketBased)
    membership(a.locationBasedIncluded, location.map(row => row.scope2!.resultSha256), 'results Scope 2 aggregate')
    membership(a.marketBasedIncluded, market.map(row => row.scope2!.resultSha256), 'results Scope 2 aggregate')
    if (!textList(a.marketBasedProvisional) || !a.marketBasedProvisional.every(sha => (a.marketBasedIncluded as string[]).includes(sha))) fail('results Scope 2 aggregate')
    subtotal(a.locationBasedSubtotal, location.map(row => row.scope2!.locationBased.total), 'results Scope 2 location-based subtotal')
    subtotal(a.marketBasedSubtotal, market.map(row => row.scope2!.marketBased.total), 'results Scope 2 market-based subtotal')
  }
  const c = keys(r.counts, ['records', 'calculated', 'held', 'withdrawn', 'excluded', 'inputNeeded', 'outsidePeriod', 'unavailable'], 'results counts')
  if (!Object.values(c).every(n => isInt(n, 0)) || c.records !== rows.length + (c.withdrawn as number)) fail('results counts')
  return r as unknown as Scope12ReportResultsV1
}

function validateChangeLog(value: unknown, d: Scope12ReportDocumentV1) {
  const log = keys(value, ['basis', 'previous', 'software', 'methods', 'setup', 'countingRules', 'records', 'subtotals', 'coverage', 'evidence', 'openIssues'], 'change log')
  const nameList = (v: unknown) => obj(v) && Object.keys(v).sort().join() === 'added,removed' && textList(v.added) && textList(v.removed) && sortedUnique(v.added) && sortedUnique(v.removed)
  if (!nameList(log.methods) || !nameList(log.coverage) || !Array.isArray(log.software) || !Array.isArray(log.countingRules) || !Array.isArray(log.subtotals) || !Array.isArray(log.evidence)) fail('change log')
  const rec = keys(log.records, ['added', 'removed', 'edited'], 'change log')
  const ref = (v: unknown) => { const x = keys(v, ['recordId', 'versionId', 'kind', 'sourceId'], 'change log'); if (!isUuid(x.recordId) || !isUuid(x.versionId) || !isFilled(x.kind) || !isText(x.sourceId)) fail('change log'); return x as unknown as Scope12RecordRefV1 }
  if (!Array.isArray(rec.added) || !Array.isArray(rec.removed) || !Array.isArray(rec.edited)) fail('change log')
  const added = rec.added.map(ref), removed = rec.removed.map(ref)
  const kgOrNull = (v: unknown) => v === null || (isText(v) && KG4.test(v))
  const edited = (rec.edited as unknown[]).map(item => {
    const e = keys(item, ['recordId', 'kind', 'sourceId', 'versionBefore', 'versionAfter', 'revisionBefore', 'revisionAfter', 'scope1Before', 'scope1After', 'locationBefore', 'locationAfter', 'marketBefore', 'marketAfter'], 'change log')
    if (!isUuid(e.recordId) || !isFilled(e.kind) || !isText(e.sourceId) || !isUuid(e.versionBefore) || !isUuid(e.versionAfter) || !isInt(e.revisionBefore, 1) || !isInt(e.revisionAfter, 1)
      || !['scope1Before', 'scope1After', 'locationBefore', 'locationAfter', 'marketBefore', 'marketAfter'].every(k => kgOrNull(e[k]))) fail('change log')
    return e as unknown as Scope12RecordEditV1
  })
  const ids = [...added, ...removed, ...edited].map(x => x.recordId)
  if (new Set(ids).size !== ids.length || ![added, removed, edited].every(list => sortedUnique(list.map(x => x.recordId)))) fail('change log')
  const pair = (v: unknown, key: string, check: (x: unknown) => boolean) => { const x = keys(v, [key, 'before', 'after'], 'change log'); if (!isText(x[key]) || !check(x.before) || !check(x.after) || x.before === x.after) fail('change log'); return x }
  const software = log.software.map(v => pair(v, 'name', x => x === null || isSha(x)))
  const rules = log.countingRules.map(v => pair(v, 'rule', x => x === null || (isText(x) && RULE.test(x))))
  const subtotals = log.subtotals.map(v => pair(v, 'basis', kgOrNull))
  const evidence = log.evidence.map(v => { const x = keys(v, ['evidenceId', 'statusBefore', 'statusAfter'], 'change log'); if (!isUuid(x.evidenceId) || ![x.statusBefore, x.statusAfter].every(s => s === null || (EVIDENCE_STATES as readonly unknown[]).includes(s)) || x.statusBefore === x.statusAfter) fail('change log'); return x })
  if (!sortedUnique(software.map(x => x.name as string)) || !sortedUnique(rules.map(x => x.rule as string)) || !sortedUnique(evidence.map(x => x.evidenceId as string))
    || !subtotals.every(x => ['scope1', 'scope2_location', 'scope2_market'].includes(x.basis as string)) || new Set(subtotals.map(x => x.basis)).size !== subtotals.length) fail('change log')
  let setup: Record<string, unknown> | null = null
  if (log.setup !== null) {
    setup = keys(log.setup, ['versionBefore', 'versionAfter', 'revisionBefore', 'revisionAfter', 'payloadSha256Before', 'payloadSha256After'], 'change log')
    if (!isUuid(setup.versionBefore) || !isUuid(setup.versionAfter) || !isInt(setup.revisionBefore, 1) || !isInt(setup.revisionAfter, 1) || !isSha(setup.payloadSha256Before) || !isSha(setup.payloadSha256After) || setup.versionBefore === setup.versionAfter) fail('change log')
  }
  let issues: Record<string, unknown> | null = null
  if (log.openIssues !== null) { issues = keys(log.openIssues, ['before', 'after'], 'change log'); issueList(issues.before, 'change log'); issueList(issues.after, 'change log'); if (same(issues.before, issues.after)) fail('change log') }
  const methods = log.methods as { added: string[]; removed: string[] }, coverage = log.coverage as { added: string[]; removed: string[] }
  if (log.basis === 'first_version') {
    if (log.previous !== null || setup !== null || issues !== null || [software, rules, subtotals, evidence, added, removed, edited, methods.added, methods.removed, coverage.added, coverage.removed].some(list => list.length > 0)) fail('change log')
    return
  }
  if (log.basis !== 'previous_approved_version') fail('change log')
  const p = keys(log.previous, ['versionId', 'revision', 'reportSha256', 'csvSha256', 'approvedBy', 'approvedAt'], 'change log')
  if (!isUuid(p.versionId) || !isInt(p.revision, 1, d.revision - 1) || !isSha(p.reportSha256) || !isSha(p.csvSha256) || !isUuid(p.approvedBy) || !isTime(p.approvedAt)) fail('change log')
  // The "after" side of every difference is this document.
  const records = new Map(d.records.map(x => [x.recordId, x]))
  const rowOf = new Map(d.results.records.map(row => [row.recordId, row]))
  for (const x of added) { const r = records.get(x.recordId); if (!r || r.versionId !== x.versionId || r.activity.kind !== x.kind || r.activity.sourceId !== x.sourceId) fail('change log') }
  for (const x of removed) if (records.has(x.recordId)) fail('change log')
  for (const e of edited) {
    const r = records.get(e.recordId), row = rowOf.get(e.recordId)
    if (!r || !row || r.versionId !== e.versionAfter || r.revision !== e.revisionAfter || r.activity.kind !== e.kind || r.activity.sourceId !== e.sourceId
      || e.scope1After !== (row.scope1?.total?.display ?? null) || e.locationAfter !== (row.scope2?.locationBased.total?.display ?? null) || e.marketAfter !== (row.scope2?.marketBased.total?.display ?? null)) fail('change log')
  }
  const sw = scope12SoftwareNames(d.methods.software)
  if (!software.every(x => x.after === (sw[x.name as string] ?? null))) fail('change log')
  if (!rules.every(x => x.after === ((d.countingRules as Record<string, string>)[x.rule as string] ?? null))) fail('change log')
  const kg = { scope1: d.assertion.totals.scope1?.kg ?? null, scope2_location: d.assertion.totals.scope2LocationBased?.kg ?? null, scope2_market: d.assertion.totals.scope2MarketBased?.kg ?? null }
  if (!subtotals.every(x => x.after === kg[x.basis as keyof typeof kg])) fail('change log')
  if (setup && (setup.versionAfter !== d.setup.versionId || setup.revisionAfter !== d.setup.revision || setup.payloadSha256After !== d.setup.payloadSha256)) fail('change log')
  const files = new Map(d.evidenceFiles.map(f => [f.id, f.status]))
  if (!evidence.every(x => x.statusAfter === (files.get(x.evidenceId as string) ?? null))) fail('change log')
  if (issues && !same(issues.after, d.readiness.openIssues)) fail('change log')
  if (!coverage.added.every(line => d.coverage.lines.includes(line)) || coverage.removed.some(line => d.coverage.lines.includes(line))) fail('change log')
}

/** The software identity as flat names, as the change log compares it: the engines, the batch wrapper and each register. */
export function scope12SoftwareNames(software: Scope12SoftwareV1): Record<string, string> {
  return { ...Object.fromEntries(SCOPE12_SOFTWARE_ENTRY_POINTS.map(([key, name]) => [name, software[key]])),
    ...Object.fromEntries(Object.entries(software.registerSha256s).map(([name, sha]) => [`register:${name}`, sha])) }
}

// --- The certificate ledger (`certificateRule` `bf11-ledger`), replayed from the document ---

/** The engines' QUANTITY pattern, the ledger's readable MWh (collection-engine-input.ts). */
const QUANTITY = /^(?:0|[1-9][0-9]{0,11})(?:\.[0-9]{1,3})?$/
const thousandths = (value: unknown): bigint | null => { if (typeof value !== 'string' || !QUANTITY.test(value)) return null; const [whole, fraction = ''] = value.split('.') as [string, string?]; return BigInt(whole) * 1000n + BigInt((fraction + '000').slice(0, 3)) }
const mwhText = (value: bigint) => { const whole = value / 1000n, fraction = (value % 1000n).toString().padStart(3, '0').replace(/0+$/, ''); return fraction ? `${whole}.${fraction}` : `${whole}` }
/** A plain decimal written canonically ("800.10" and "800.1" agree); any other text as written (the ledger's rate comparison). */
const sameNumber = (value: unknown) => { if (typeof value !== 'string') return value ?? null; const m = /^([0-9]+)(?:\.([0-9]+))?$/.exec(value); if (!m) return value; const whole = m[1]!.replace(/^0+(?=[0-9])/, ''), fraction = (m[2] ?? '').replace(/0+$/, ''); return fraction ? `${whole}.${fraction}` : whole }
const isAscii = (text: string) => /^[\x00-\x7f]*$/.test(text)
/** ASCII, the full-width forms U+FF01-U+FF5E and U+3000: text whose identity key is the same under every Unicode version. */
const isStable = (text: string) => /^[\x00-\x7f\uff01-\uff5e\u3000]*$/.test(text)
/**
 * The identity rule (`bf11-identity-text-v1`) on text of ASCII, full-width forms (U+FF01-U+FF5E) and U+3000 only. Such text
 * gives the same key under every Unicode version: NFKC maps U+FF01-U+FF5E to U+0021-U+007E (code point - 0xFEE0) and U+3000
 * to U+0020, as it has since Unicode 3.2; no ASCII character is default-ignorable, Cf or Pd other than "-"; step 4's white
 * space within ASCII is U+0009-U+000D and U+0020; upper case maps a-z only. Any other text depends on the Unicode version (for
 * example U+0264 upper-cases to U+A7CB from Unicode 16 on, and stays U+0264 in 15.1; U+10D6E is Pd only from 16.0), so it is
 * never recomputed here: a validator on a newer Unicode must not refuse an older document. The offline verifier (S12-4)
 * replays it with the character databases the block records.
 */
export function scope12StableIdentityTextV1(text: string): string {
  if (!isStable(text)) throw new Error('Not ASCII or full-width.')
  const nfkc = text.replace(/[\uff01-\uff5e]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\u3000/g, ' ')
  return nfkc.replace(/^[\t-\r ]+|[\t-\r ]+$/g, '').replace(/[\t-\r ]+/g, ' ').replace(/[a-z]/g, c => c.toUpperCase())
}
const stableIdentity = (text: string): string | undefined => isStable(text) ? scope12StableIdentityTextV1(text) : undefined
/**
 * What every output of the identity rule satisfies under any Unicode version (explicit characters only): not blank; no a-z;
 * no U+2212 or U+2800; no character step 2 removes under every version (U+00AD, U+034F, U+180B-U+180F, U+200B-U+200F,
 * U+202A-U+202E, U+2060-U+2064, U+FE00-U+FE0F, U+FEFF, U+E0000-U+E0FFF); of step 4's white space only single U+0020 inside.
 */
const keyShape = (key: string) => key !== '' && !/^ | $|  /.test(key)
  && !/[a-z\u2212\u2800\t-\r\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff\u00ad\u034f\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufe00-\ufe0f\u{e0000}-\u{e0fff}]/u.test(key)
const RATE_TYPE = 'supplier_specific_rate'
const INSTRUMENT_TYPES = ['energy_attribute_certificate', 'power_purchase_agreement', 'green_tariff', RATE_TYPE]
const LEDGER_NOTE = new RegExp(`^instrument_([1-9][0-9]*)_(${SCOPE12_LEDGER_CODES.join('|')})(?::[\\s\\S]*)?$`)
const A01_NOTE = new RegExp(`^instrument_[1-9][0-9]*_(${SCOPE12_A01_ONLY_CODES.join('|')})(?::[\\s\\S]*)?$`)
/** A compared value: `raw` as stored, `norm` its comparison form (undefined: depends on the Unicode version), `family` a prefix that differs whatever the version (the rate utility: EIA ID or name). */
type Compared = { raw: string; norm: string | undefined; family?: string }
const exact = (raw: string): Compared => ({ raw, norm: raw })
const textField = (raw: string): Compared => ({ raw, norm: stableIdentity(raw) })
/** true: every value agrees; false: two differ; null: only the recorded Unicode version's database can tell (left to S12-4). */
function agree(values: Compared[]): boolean | null {
  const families = values.filter(v => v.family !== undefined).map(v => v.family)
  if (families.some(f => f !== families[0])) return false
  const norms = values.filter(v => v.norm !== undefined).map(v => v.norm)
  if (norms.some(n => n !== norms[0])) return false
  return values.every(v => v.raw === values[0]!.raw) || values.every(v => v.norm !== undefined) ? true : null
}
type LedgerRow = { plan: { action: string; notes: string[] }; inSubtotal: { scope2MarketBased: boolean } }
type ParsedClaim = { c: Scope12LedgerClaimV1; inst: Record<string, unknown>; record: Scope12ReportRecordV1 }
const CLAIM_KEYS = ['recordId', 'versionId', 'instrument', 'type', 'instrumentId', 'registry', 'faceMwh', 'vintageYear', 'generationTechnology', 'rateLbPerMwh', 'mwh', 'consumedMwh', 'outcome', 'codes']

/**
 * The ledger block under `bf11-ledger`, replayed from the document alone (records, evidence files at freeze, rows). Checks:
 * - the claim universe: every instrument of every listed electricity record exactly once (entries or `withoutIdentity`), each
 *   claim naming a listed record version and an instrument position on it, with exactly that instrument's stated values;
 * - order: entries by ascending identity key; claims by the record's `firstSavedAt`, record ID, then position;
 * - identity: an ASCII ID's key recomputed exactly; every key of the rule's shape; one stated ID, one key; a claim listed
 *   without identity has none an ASCII replay would give it;
 * - conflicts: a group whose claims differ on type, registry (normalised), face, vintage or technology (rates: type, registry,
 *   rate, vintage, utility) must be a conflict, and one whose claims provably agree must not;
 * - arithmetic: face granted whole in ledger order while it lasts, unreadable MWh consuming nothing; allocated = the sum
 *   consumed <= face; remaining = face - allocated; `face_value_exceeded` exactly on the claims that did not fit;
 * - codes: `evidence_missing` exactly without a document; `evidence_identity_conflict` exactly where the cited file (unless
 *   rejected or failed at freeze) is cited under two keys; `outcome` held exactly with a hold code;
 * - rows: each record's ledger notes equal its claims' codes (a held row the plan stopped before its instruments has none);
 *   a record with a held claim has no market-based figure counted.
 * Left to the offline verifier S12-4: keys and comparisons of non-ASCII text under the recorded Unicode version; the
 * notes' details (named records, caps, the "not counted either" reasons); the engines' market-based results.
 */
export function validateScope12LedgerV1(value: unknown, records: ReadonlyMap<string, Scope12ReportRecordV1>, files: ReadonlyMap<string, { sha256: string; status: string }>, rows: ReadonlyMap<string, LedgerRow>): Scope12LedgerV1 {
  const ledger = keys(value, ['identityRule', 'normalizationUnicodeVersion', 'propertyUnicodeVersion', 'runtime', 'entries', 'withoutIdentity'], 'ledger')
  const version = (v: unknown) => isText(v) && /^[1-9][0-9]?\.[0-9]{1,2}$/.test(v)
  if (ledger.identityRule !== SCOPE12_LEDGER_IDENTITY_RULE_V1 || !version(ledger.normalizationUnicodeVersion) || !version(ledger.propertyUnicodeVersion) || !isText(ledger.runtime) || !/^[a-z][a-z0-9_-]{0,19} [0-9A-Za-z.+_-]{1,40}$/.test(ledger.runtime)
    || !Array.isArray(ledger.entries) || !Array.isArray(ledger.withoutIdentity)) fail('ledger')
  const universe = new Set<string>()
  for (const r of records.values()) if (r.activity.kind === 'electricity') {
    const instruments = r.activity.payload.instruments
    if (!Array.isArray(instruments) || !instruments.every(obj)) fail(`ledger: record ${r.recordId} instruments`)
    instruments.forEach((_, i) => universe.add(`${r.versionId}#${i + 1}`))
  }
  const claimed = new Set<string>(), byRecord = new Map<string, Map<number, string[]>>()
  const claim = (raw: unknown): ParsedClaim => {
    const c = keys(raw, CLAIM_KEYS, 'ledger claim') as unknown as Scope12LedgerClaimV1
    const record = isText(c.recordId) ? records.get(c.recordId) : undefined
    const instruments = record?.activity.payload.instruments as Array<Record<string, unknown>> | undefined
    if (!record || record.versionId !== c.versionId || record.activity.kind !== 'electricity' || !Array.isArray(instruments) || !isInt(c.instrument, 1, instruments.length)) fail('ledger claim: record or position')
    const inst = instruments[c.instrument - 1]!
    if (!isText(c.type) || !(c.instrumentId === null || isText(c.instrumentId)) || !(c.registry === null || isText(c.registry)) || !(c.faceMwh === null || isText(c.faceMwh)) || !isInt(c.vintageYear, 0) || !isText(c.generationTechnology) || !isText(c.mwh)
      || c.type !== inst.type || c.instrumentId !== (inst.instrumentId ?? null) || c.registry !== (inst.registry ?? null) || c.faceMwh !== (inst.faceMwh ?? null) || c.vintageYear !== inst.vintageYear
      || c.generationTechnology !== inst.generationTechnology || !same(c.rateLbPerMwh, inst.rateLbPerMwh ?? null) || c.mwh !== inst.mwh) fail('ledger claim: stated values')
    if (!(c.consumedMwh === null || isDecimal(c.consumedMwh)) || !Array.isArray(c.codes) || !c.codes.every(code => (SCOPE12_LEDGER_CODES as readonly unknown[]).includes(code)) || new Set(c.codes).size !== c.codes.length) fail('ledger claim')
    if ((c.outcome === 'held') !== c.codes.some(code => (SCOPE12_LEDGER_HOLD_CODES as readonly string[]).includes(code)) || (c.outcome !== 'held' && c.outcome !== 'granted')) fail('ledger claim: outcome')
    if (c.codes.includes('evidence_missing') !== !inst.evidenceReference) fail('ledger claim: evidence_missing')
    const at = `${c.versionId}#${c.instrument}`
    if (claimed.has(at)) fail('ledger claim: listed twice')
    claimed.add(at)
    const perRecord = byRecord.get(c.recordId) ?? new Map<number, string[]>(); perRecord.set(c.instrument, c.codes); byRecord.set(c.recordId, perRecord)
    return { c, inst, record }
  }
  const before = (a: ParsedClaim, b: ParsedClaim) => a.record.firstSavedAt < b.record.firstSavedAt || (a.record.firstSavedAt === b.record.firstSavedAt && (a.c.recordId < b.c.recordId || (a.c.recordId === b.c.recordId && a.c.instrument < b.c.instrument)))
  const ordered = (list: ParsedClaim[], what: string) => { for (let i = 1; i < list.length; i++) if (!before(list[i - 1]!, list[i]!)) fail(`${what} order`) }
  const positiveFace = (face: unknown) => { const t = thousandths(face); return t !== null && t > 0n }

  // Claims the ledger could not key.
  const keyless = (ledger.withoutIdentity as unknown[]).map(claim)
  ordered(keyless, 'ledger: claims without identity')
  for (const { c } of keyless) {
    if (!c.codes.includes('identity_required') || c.codes.some(code => code !== 'identity_required' && code !== 'evidence_missing') || c.consumedMwh !== null) fail('ledger: claim without identity')
    const id = c.instrumentId === null ? undefined : stableIdentity(c.instrumentId)
    if (INSTRUMENT_TYPES.includes(c.type) && id !== undefined && id !== '' && (c.type === RATE_TYPE || positiveFace(c.faceMwh))) fail('ledger: claim without identity has one')
  }

  // Entries, one per key.
  const keyOfId = new Map<string, string>(), keysByFile = new Map<string, Set<string>>()
  const fileOf = (inst: Record<string, unknown>) => { const f = isText(inst.evidenceReference) ? files.get(inst.evidenceReference) : undefined; return f && f.status !== 'rejected' && f.status !== 'error' ? f.sha256 : null }
  const entries: Array<{ e: Scope12LedgerEntryV1; claims: ParsedClaim[] }> = []
  let previous: string | null = null
  for (const raw of ledger.entries as unknown[]) {
    const e = keys(raw, ['identityKey', 'conflict', 'rate', 'faceMwh', 'allocatedMwh', 'remainingMwh', 'claims'], 'ledger entry') as unknown as Scope12LedgerEntryV1
    if (!isText(e.identityKey) || !keyShape(e.identityKey) || (previous !== null && e.identityKey <= previous) || typeof e.conflict !== 'boolean' || typeof e.rate !== 'boolean' || !Array.isArray(e.claims) || e.claims.length === 0) fail('ledger entry')
    previous = e.identityKey
    const list = (e.claims as unknown[]).map(claim)
    ordered(list, `ledger entry ${e.identityKey}`)
    for (const { c, inst } of list) {
      if (!INSTRUMENT_TYPES.includes(c.type) || c.instrumentId === null || (c.type !== RATE_TYPE && !positiveFace(c.faceMwh)) || c.codes.includes('identity_required')) fail('ledger entry: a claim without identity')
      const stable = stableIdentity(c.instrumentId)
      if ((stable !== undefined && stable !== e.identityKey) || (keyOfId.get(c.instrumentId) ?? e.identityKey) !== e.identityKey) fail(`ledger entry ${e.identityKey}: identity key`)
      keyOfId.set(c.instrumentId, e.identityKey)
      const file = fileOf(inst)
      if (file !== null) { const set = keysByFile.get(file) ?? new Set<string>(); set.add(e.identityKey); keysByFile.set(file, set) }
    }
    entries.push({ e, claims: list })
  }
  for (const { e, claims } of entries) {
    const what = `ledger entry ${e.identityKey}`
    const rate = claims.every(({ c }) => c.type === RATE_TYPE)
    if (e.rate !== rate) fail(`${what}: rate`)
    // What must agree on one ID (the CEO ruling on QA F-1 of PR #81).
    const registry = ({ c }: ParsedClaim) => textField(c.registry ?? '')
    const utility = ({ record }: ParsedClaim) => { const p = record.activity.payload as { utilityEiaId?: unknown; utilityName?: unknown }, eia = p.utilityEiaId, name = isText(p.utilityName) ? p.utilityName : ''
      // The live ledger keys a rate's utility by `eia:<EIA ID trimmed>` when there is one, else `name:<normalised name>`: an
      // EIA ID and a name always differ. A non-ASCII EIA ID is "eia" for sure only with an ASCII non-space character in it.
      if (isText(eia) && !isAscii(eia)) return { raw: `eia?${eia}\u0000${name}`, norm: undefined, family: /[\x21-\x7e]/.test(eia) ? 'eia' : undefined }
      const trimmed = isText(eia) ? eia.replace(/^[\t-\r ]+|[\t-\r ]+$/g, '') : ''
      return trimmed ? { ...exact(`eia:${trimmed}`), family: 'eia' } : { raw: `name:${name}`, norm: isStable(name) ? `name:${scope12StableIdentityTextV1(name)}` : undefined, family: 'name' } }
    const rateText = ({ c }: ParsedClaim) => exact([c.rateLbPerMwh?.co2, c.rateLbPerMwh?.ch4, c.rateLbPerMwh?.n2o].map(sameNumber).map(v => v ?? '–').join(' / '))
    const fields: Array<(p: ParsedClaim) => Compared> = [p => exact(p.c.type), registry, ...(rate
      ? [rateText, (p: ParsedClaim) => exact(String(p.c.vintageYear)), utility]
      : [(p: ParsedClaim) => exact(mwhText(thousandths(p.c.faceMwh) ?? 0n)), (p: ParsedClaim) => exact(String(p.c.vintageYear)), (p: ParsedClaim) => exact(p.c.generationTechnology)])]
    const verdicts = fields.map(field => agree(claims.map(field)))
    if ((verdicts.includes(false) && !e.conflict) || (verdicts.every(v => v === true) && e.conflict)) fail(`${what}: conflict`)
    if (claims.some(({ c }) => c.codes.includes('identity_conflict') !== e.conflict)) fail(`${what}: conflict codes`)
    if (e.conflict || rate) {
      if (e.faceMwh !== null || e.allocatedMwh !== null || e.remainingMwh !== null || claims.some(({ c }) => c.consumedMwh !== (rate || thousandths(c.mwh) === null ? null : '0') || c.codes.includes('face_value_exceeded'))) fail(`${what}: allocation`)
    } else {
      // Granted whole in ledger order while the face lasts; a claim that does not fit consumes nothing and is held.
      const face = thousandths(claims[0]!.c.faceMwh)!
      let left = face
      for (const { c } of claims) {
        const mwh = thousandths(c.mwh), fits = mwh !== null && mwh <= left
        if (fits) left -= mwh
        // M-3: an unreadable MWh drew nothing that can be stated: null ("not determined"), never "0".
        if (c.consumedMwh !== (mwh === null ? null : fits ? mwhText(mwh) : '0') || c.codes.includes('face_value_exceeded') !== (mwh !== null && !fits)) fail(`${what}: allocation`)
      }
      if (e.faceMwh !== mwhText(face) || e.allocatedMwh !== mwhText(face - left) || e.remainingMwh !== mwhText(left)) fail(`${what}: allocation`)
    }
    for (const { c, inst } of claims) { const file = fileOf(inst); if (c.codes.includes('evidence_identity_conflict') !== (file !== null && keysByFile.get(file)!.size > 1)) fail(`${what}: evidence identity conflict`) }
  }
  if (claimed.size !== universe.size || [...claimed].some(at => !universe.has(at))) fail('ledger: an instrument is not claimed')

  // The rows: each record's ledger notes are its claims' codes; a held claim leaves no market-based figure counted.
  for (const [recordId, perRecord] of byRecord) {
    const row = rows.get(recordId)
    if (!row) fail('ledger: a claim without a row')
    const notes = new Map<number, string[]>()
    for (const text of row.plan.notes) { const m = LEDGER_NOTE.exec(text); if (m) { const n = Number(m[1]); if (!perRecord.has(n)) fail(`ledger: row ${recordId} notes`); notes.set(n, [...(notes.get(n) ?? []), m[2]!]) } }
    const stoppedBefore = row.plan.action === 'hold' && !row.plan.notes.some(text => text.startsWith('instrument_'))
    if (!stoppedBefore) for (const [n, codes] of perRecord) if (!same(notes.get(n) ?? [], codes)) fail(`ledger: row ${recordId} notes`)
    if (row.inSubtotal.scope2MarketBased && [...perRecord.values()].some(codes => codes.some(code => (SCOPE12_LEDGER_HOLD_CODES as readonly string[]).includes(code)))) fail(`ledger: row ${recordId} counts a held claim`)
  }
  return ledger as unknown as Scope12LedgerV1
}

/**
 * A stored v1 document, checked for structure and internal consistency only (see the file header). Throws
 * `Invalid Scope 1 and 2 report <part> (v1).` naming the first part that does not hold.
 */
export function validateScope12ReportDocumentV1(value: unknown, companyId: string): Scope12ReportDocumentV1 {
  const d = keys(value, ['profile', 'companyId', 'periodStart', 'periodEndExclusive', 'revision', 'assertion', 'countingRules', 'setup', 'records', 'results', 'methods', 'evidenceFiles', 'ledger', 'coverage', 'readiness', 'changeLog', 'inputs'], 'document')
  if (d.profile !== SCOPE12_REPORT_PROFILE_V1 || !isUuid(companyId) || d.companyId !== companyId || !isInt(d.revision, 1, 10_000)) fail('document')
  const { start, endExclusive } = period({ start: d.periodStart, endExclusive: d.periodEndExclusive }, 'document period')

  // Counting rules: short identifiers; A-01's file count has no ledger, every other certificate rule has one.
  const rules = keys(d.countingRules, SCOPE12_COUNTING_RULE_KEYS, 'counting rules')
  if (!Object.values(rules).every(v => isText(v) && RULE.test(v))) fail('counting rules')

  // Setup: the whole decoded payload, bound by its hash; the period is the document's.
  const setup = keys(d.setup, ['versionId', 'revision', 'payloadSha256', 'payload'], 'setup')
  if (!isUuid(setup.versionId) || !isInt(setup.revision, 1) || !isSha(setup.payloadSha256) || !obj(setup.payload)) fail('setup')
  if (scope12Sha256(scope12CanonicalJson(setup.payload)) !== setup.payloadSha256) fail('setup hash')
  const payload = setup.payload as { reportingPeriod?: { start?: unknown; endExclusive?: unknown }; company?: { legalName?: unknown; tradingName?: unknown }; boundary?: { approach?: unknown } }
  if (payload.reportingPeriod?.start !== start || payload.reportingPeriod?.endExclusive !== endExclusive) fail('setup period')

  // Records: one per listed row, sorted by record ID, each activity re-hashed.
  if (!Array.isArray(d.records)) fail('records')
  const records = new Map<string, Scope12ReportRecordV1>()
  let lastRecord = ''
  for (const item of d.records as unknown[]) {
    const r = keys(item, ['recordId', 'versionId', 'revision', 'firstSavedAt', 'versionSavedAt', 'correctionReason', 'activitySha256', 'activity'], 'record')
    if (!isUuid(r.recordId) || !isUuid(r.versionId) || !isInt(r.revision, 1) || !isTime(r.firstSavedAt) || !isTime(r.versionSavedAt) || r.firstSavedAt > r.versionSavedAt || (r.revision === 1 && r.firstSavedAt !== r.versionSavedAt)
      || !(r.correctionReason === null || isText(r.correctionReason)) || !isSha(r.activitySha256) || !obj(r.activity)) fail('record')
    const a = r.activity
    if (!isFilled(a.kind) || a.state !== 'active' || !isText(a.sourceId) || !isLocationId(a.locationId) || !textList(a.evidenceIds) || !obj(a.payload) || !obj(a.period) || !obj(a.quantity)) fail(`record ${r.recordId}`)
    if (scope12Sha256(scope12CanonicalJson(a)) !== r.activitySha256) fail(`record ${r.recordId} activity hash`)
    if (records.size && lastRecord >= r.recordId) fail('records order')
    lastRecord = r.recordId
    records.set(r.recordId, r as unknown as Scope12ReportRecordV1)
  }

  // Results, each row bound to its record version and activity.
  const results = validateResults(d.results, companyId)
  const rs = results.setup
  if (rs.revision !== setup.revision || rs.period.start !== start || rs.period.endExclusive !== endExclusive || rs.legalName !== payload.company?.legalName || rs.tradingName !== payload.company?.tradingName || rs.boundaryApproach !== payload.boundary?.approach) fail('results setup')
  if (results.records.length !== records.size) fail('records')
  // QA M4: each row's period result recomputed against the report period under the rule the document names. `whole-record-inside`
  // is the results route's `checkPeriod` (half-open ISO dates, as period-coverage.ts compares them): inside when the record
  // lies wholly in [start, endExclusive), outside when it does not touch it, partial otherwise.
  // QA R1: v1 knows one period rule; a document naming another cannot be checked, so it is refused (a new rule is a new profile).
  if (rules.periodRule !== 'whole-record-inside') fail('counting rules: period rule')
  for (const row of results.records) {
    const expected = row.period.start >= start && row.period.endExclusive <= endExclusive ? 'inside' : row.period.endExclusive <= start || row.period.start >= endExclusive ? 'outside' : 'partial'
    if (row.periodCheck !== expected) fail(`results row ${row.recordId} period check`)
  }
  const evidenceFiles = Array.isArray(d.evidenceFiles) ? d.evidenceFiles as unknown[] : fail('evidence files')
  const files = new Map<string, Scope12EvidenceFileV1>()
  let lastFile = ''
  for (const item of evidenceFiles) {
    const f = keys(item, ['id', 'originalName', 'mediaType', 'byteLength', 'sha256', 'status', 'statusEventId', 'statusEventSeq', 'statusAt'], 'evidence file')
    if (!isUuid(f.id) || !isText(f.originalName) || !isFilled(f.mediaType) || !isInt(f.byteLength, 0) || !isSha(f.sha256) || !(EVIDENCE_STATES as readonly unknown[]).includes(f.status) || !isUuid(f.statusEventId) || !isInt(f.statusEventSeq, 1) || !isTime(f.statusAt)) fail('evidence file')
    if (files.size && lastFile >= f.id) fail('evidence files order')
    lastFile = f.id
    files.set(f.id, f as unknown as Scope12EvidenceFileV1)
  }
  const linked = new Set<string>()
  for (const row of results.records) {
    const r = records.get(row.recordId), a = r?.activity as (Scope12ReportRecordV1['activity'] & { period: unknown; quantity: { originalValue?: unknown; originalUnit?: unknown }; quality?: unknown; estimateBasis?: unknown }) | undefined
    if (!r || !a || r.versionId !== row.versionId || r.revision !== row.revision || r.activitySha256 !== row.activitySha256) fail(`results row ${row.recordId} record`)
    if (a.kind !== row.kind || a.sourceId !== row.sourceId || a.locationId !== row.locationId || !same(a.period, row.period) || a.quantity.originalValue !== row.quantity.value || a.quantity.originalUnit !== row.quantity.unit
      || a.quality !== row.quality || a.estimateBasis !== row.estimateBasis || !same(a.evidenceIds, row.evidence.map(f => f.id))) fail(`results row ${row.recordId} activity`)
    for (const f of row.evidence) {
      const file = files.get(f.id)
      if (f.status === 'missing' ? file !== undefined || f.name !== null || f.sha256 !== null : !file || file.originalName !== f.name || file.sha256 !== f.sha256 || file.status !== f.status) fail(`results row ${row.recordId} evidence`)
      linked.add(f.id)
    }
  }
  if (files.size !== [...files.keys()].filter(id => linked.has(id)).length) fail('evidence files: a file no row links')
  // S12-2b (BF-01g): each row's `inCoverageSet` recomputed from its activity and the setup payload. v1 replays only coverage
  // rule `bf13b` with boundary rule `collectionBoundaryHold` (rule (a), CEO ruling of 14 Nov 2026); any other identifier is refused.
  if (rules.coverageRule !== 'bf13b' || rules.boundaryRule !== 'collectionBoundaryHold') fail('counting rules: coverage rule')
  for (const row of results.records) if (row.inCoverageSet !== !scope12OutsideCoverageSetV1(records.get(row.recordId)!.activity, setup.payload)) fail(`results row ${row.recordId} coverage set`)

  // Methods: one description per method that produced a figure; the software that ran them.
  const methods = keys(d.methods, ['descriptions', 'software'], 'methods')
  const software = keys(methods.software, [...SCOPE12_SOFTWARE_ENTRY_POINTS.map(([key]) => key), 'registerSha256s'], 'methods software')
  if (!SCOPE12_SOFTWARE_ENTRY_POINTS.every(([key]) => isSha(software[key])) || !obj(software.registerSha256s)) fail('methods software')
  const registers = Object.entries(software.registerSha256s)
  if (registers.length < 1 || registers.length > 10 || !registers.every(([name, sha]) => REGISTER.test(name) && isSha(sha))) fail('methods software')
  if (!Array.isArray(methods.descriptions)) fail('methods')
  const descriptions = new Map<string, Record<string, unknown>>()
  let lastDescription = ''
  for (const item of methods.descriptions as unknown[]) {
    if (!obj(item) || !isFilled(item.id) || !isSha(item.engineSha256) || !isSha(item.registerSha256) || descriptions.has(item.id)) fail('methods')
    if (descriptions.size && lastDescription >= item.id) fail('methods order')
    lastDescription = item.id
    descriptions.set(item.id, item)
  }
  for (const m of results.methods) {
    const described = descriptions.get(m.methodVersionId)
    if (!described || described.engineSha256 !== m.engineSha256 || described.registerSha256 !== m.registerSha256) fail(`methods: ${m.methodVersionId}`)
    if (m.engineSha256 !== (m.scope === 1 ? software.scope1EngineSha256 : software.scope2EngineSha256) || !registers.some(([, sha]) => sha === m.registerSha256)) fail(`methods software: ${m.methodVersionId}`)
  }
  if (descriptions.size !== new Set(results.methods.map(m => m.methodVersionId)).size) fail('methods: a description of a method that produced no figure')

  // Ledger: none under A-01's file count; under BF-11's ledger (schema 32 and above), replayed from the document. v1 knows
  // these two certificate rules only; any other is refused (as the period and coverage rules are).
  if (rules.certificateRule !== SCOPE12_CERTIFICATE_RULE_A01 && rules.certificateRule !== SCOPE12_CERTIFICATE_RULE_BF11) fail('counting rules: certificate rule')
  if (rules.certificateRule === SCOPE12_CERTIFICATE_RULE_A01 ? d.ledger !== null : d.ledger === null) fail('ledger')
  // M-2 (QA of PR #98): a rule's own notes and data never appear under the other rule. Under A-01 no row carries a ledger note
  // and no instrument carries identity (schema 31 refuses `instrumentId`, `registry` and `faceMwh`: 0032 first allows them);
  // under BF-11 no row carries A-01's `evidence_shared`.
  const a01 = rules.certificateRule === SCOPE12_CERTIFICATE_RULE_A01
  for (const row of results.records) if (row.plan.notes.some(note => (a01 ? LEDGER_NOTE : A01_NOTE).test(note))) fail(`results row ${row.recordId}: a note of the other certificate rule`)
  if (a01) for (const r of records.values()) { const instruments = r.activity.payload.instruments; if (Array.isArray(instruments) && instruments.some(i => obj(i) && ('instrumentId' in i || 'registry' in i || 'faceMwh' in i))) fail(`record ${r.recordId}: instrument identity under a01-file-count`) }
  if (d.ledger !== null) validateScope12LedgerV1(d.ledger, records, files, new Map(results.records.map(row => [row.recordId, row])))

  // Coverage (setup answers still open, possible gaps, the printed lines) and readiness (the open issues an approval acknowledges).
  const coverage = keys(d.coverage, ['setupOpen', 'gaps', 'lines'], 'coverage')
  if (!Array.isArray(coverage.setupOpen) || !Array.isArray(coverage.gaps) || !textList(coverage.lines) || coverage.lines.length === 0 || !coverage.lines.every(isFilled)) fail('coverage')
  for (const item of coverage.setupOpen as unknown[]) { const x = keys(item, ['id', 'title', 'detail', 'scopes'], 'coverage'); if (!isFilled(x.id) || !isText(x.title) || !isText(x.detail) || !Array.isArray(x.scopes) || !x.scopes.every(s => s === 1 || s === 2)) fail('coverage') }
  for (const item of coverage.gaps as unknown[]) { const x = keys(item, ['id', 'scope', 'title', 'detail', 'note', 'noteFrom'], 'coverage'); if (!isFilled(x.id) || (x.scope !== 1 && x.scope !== 2) || !isText(x.title) || !isText(x.detail) || !(x.note === null || isText(x.note)) || (x.noteFrom !== 'site' && x.noteFrom !== 'source')) fail('coverage') }
  const readiness = keys(d.readiness, ['openIssues'], 'readiness')
  issueList(readiness.openIssues, 'readiness')

  // Assertion: what the preparer asserts, equal to the document's own results.
  const as = keys(d.assertion, ['criteria', 'statement', 'companyId', 'legalName', 'tradingName', 'consolidationApproach', 'period', 'totals', 'completeness', 'reportedOutsideScopes', 'estimatedRecords', 'unknownQualityRecords', 'allMethodsReleased', 'preparedBy', 'preparedAt', 'environment', 'label'], 'assertion')
  if (!isFilled(as.criteria) || !isFilled(as.statement) || as.companyId !== companyId || as.legalName !== rs.legalName || as.tradingName !== rs.tradingName || as.consolidationApproach !== rs.boundaryApproach || !same(as.period, { start, endExclusive })) fail('assertion')
  const totals = keys(as.totals, ['scope1', 'scope2LocationBased', 'scope2MarketBased'], 'assertion totals')
  const figure = (aggregateTotal: Scope12Total | undefined, included: readonly string[] | undefined) => aggregateTotal && included?.length ? { kg: aggregateTotal.display, tonnesExact: scope12ExactTonnes(aggregateTotal.display), tonnes2dp: scope12PrintedTonnes(aggregateTotal.unrounded) } : null
  if (!same(totals.scope1, figure(results.scope1?.knownSourceSubtotal, results.scope1?.includedResults)) || !same(totals.scope2LocationBased, figure(results.scope2?.locationBasedSubtotal, results.scope2?.locationBasedIncluded))
    || !same(totals.scope2MarketBased, figure(results.scope2?.marketBasedSubtotal, results.scope2?.marketBasedIncluded))) fail('assertion totals')
  const completeness = keys(as.completeness, ['scope1', 'scope2Location', 'scope2Market'], 'assertion completeness')
  if (!Object.values(completeness).every(isFilled)) fail('assertion completeness')
  // S12-2b: the statements are the server's own (results.coverage and results.completeness), frozen once each; wording stays open.
  if (!same(results.coverage, d.coverage)) fail('results coverage')
  if (!same(results.completeness, as.completeness)) fail('results completeness')
  if (!same(as.reportedOutsideScopes, results.scope1?.reportedOutsideScopes ?? [])) fail('assertion memo items')
  // QA S4: what the document itself determines is recomputed: the printed report's two record counts, the results counts
  // and the open issues that do not rest on note codes or on facts outside the document.
  const rows = results.records
  const engineHold = (row: typeof rows[number]) => { if (row.outcome !== 'calculated') return null; const st = row.scope1 ? row.scope1.status : row.scope2 ? row.scope2.locationBased.status : null; return st === 'input_needed' || st === 'review_required' || st === 'excluded' ? st : null }
  const estimates = (result: unknown) => obj(result) && Array.isArray(result.estimates) ? result.estimates.length : 0
  if (as.estimatedRecords !== rows.filter(row => row.quality === 'estimated' || estimates(row.scope1) > 0 || estimates(row.scope2) > 0).length) fail('assertion estimated records')
  if (as.unknownQualityRecords !== rows.filter(row => row.outcome === 'calculated' && engineHold(row) === null && row.quality === 'unknown').length) fail('assertion unknown-quality records')
  const counts = results.counts, withdrawn = counts.withdrawn
  const periodHeld = (row: typeof rows[number]) => row.plan.status !== 'excluded' && (row.periodCheck === 'outside' || row.periodCheck === 'partial')
  const expectedCounts = {
    records: rows.length + withdrawn, calculated: rows.filter(row => row.outcome === 'calculated' && engineHold(row) === null).length, held: rows.filter(row => row.outcome === 'held').length + withdrawn, withdrawn,
    excluded: rows.filter(row => row.plan.status === 'excluded' || engineHold(row) === 'excluded').length,
    inputNeeded: rows.filter(row => !periodHeld(row) && (row.plan.status === 'input_needed' || engineHold(row) === 'input_needed' || engineHold(row) === 'review_required')).length,
    outsidePeriod: rows.filter(periodHeld).length, unavailable: rows.filter(row => row.outcome === 'refused').length,
  }
  if (!same(counts, expectedCounts)) fail('results counts')
  const issues = readiness.openIssues as Scope12OpenIssue[]
  // Not derivable from the document: counted possible duplicates (they rest on plan note codes, which v1 keeps opaque) and
  // failed release checks (a fact of the run, not of the document), and any code a later writer adds. Taken as stated.
  const DERIVED = ['records_not_counted', 'setup_answers_open', 'coverage_gaps', 'partly_calculated', 'market_based_not_counted', 'unreleased_methods']
  const derived: Scope12OpenIssue[] = []
  const add = (basis: Scope12OpenIssue['basis'], code: string, count: number) => { if (count > 0) derived.push({ basis, code, count }) }
  const notCounted = (row: typeof rows[number]) => row.plan.status !== 'excluded' && (row.outcome !== 'calculated' || engineHold(row) === 'input_needed' || engineHold(row) === 'review_required')
  const cov = d.coverage as unknown as Scope12ReportDocumentV1['coverage']
  for (const scope of [1, 2] as const) for (const basis of scope === 1 ? ['scope1'] as const : ['scope2_location', 'scope2_market'] as const) {
    add(basis, 'records_not_counted', rows.filter(row => row.scope === scope && notCounted(row)).length)
    add(basis, 'setup_answers_open', cov.setupOpen.filter(item => item.scopes.includes(scope)).length)
    add(basis, 'coverage_gaps', cov.gaps.filter(gap => gap.scope === scope).length)
  }
  const len = (v: unknown) => Array.isArray(v) ? v.length : 0
  const a1 = results.scope1 as (Record<string, unknown> & { complete: boolean }) | null, a2 = results.scope2 as (Record<string, unknown> & { locationBasedComplete: boolean; marketBasedComplete: boolean; marketBasedProvisional: string[] }) | null
  if (a1 && !a1.complete) add('scope1', 'partly_calculated', Math.max(1, len(a1.incompleteResults) + len(a1.notCalculated)))
  if (a2 && !a2.locationBasedComplete) add('scope2_location', 'partly_calculated', Math.max(1, len(a2.locationBasedNotCalculated)))
  if (a2 && !a2.marketBasedComplete) add('scope2_market', 'partly_calculated', Math.max(1, len(a2.marketBasedNotCalculated) + a2.marketBasedProvisional.length))
  add('scope2_market', 'market_based_not_counted', rows.filter(row => row.scope2 && row.scope2.locationBased.status === 'complete' && (row.scope2.marketBased.status === 'input_needed' || row.scope2.marketBased.status === 'review_required')).length)
  add('all', 'unreleased_methods', results.methods.filter(m => m.releaseStatus !== 'released_beta').length)
  const key = (i: Scope12OpenIssue) => `${i.basis}|${i.code}`
  const expectedIssues = [...derived, ...issues.filter(i => !DERIVED.includes(i.code))].sort((x, y) => key(x) < key(y) ? -1 : key(x) > key(y) ? 1 : 0)
  if (!same(issues, expectedIssues)) fail('readiness open issues')
  if (as.allMethodsReleased !== (results.methods.length > 0 && results.methods.every(m => m.releaseStatus === 'released_beta'))) fail('assertion release rule')
  if (!isUuid(as.preparedBy) || !isTime(as.preparedAt) || as.environment !== results.environment || as.label !== results.label) fail('assertion')

  // Inputs: the setup version, every record version (sorted, distinct) and the evidence status each file had at freeze.
  const inputs = keys(d.inputs, ['setupVersionId', 'recordVersionIds', 'evidenceSnapshot'], 'inputs')
  if (inputs.setupVersionId !== setup.versionId || !same(inputs.recordVersionIds, [...records.values()].map(r => r.versionId).sort()) || new Set(inputs.recordVersionIds as string[]).size !== records.size) fail('inputs')
  if (!same(inputs.evidenceSnapshot, [...files.values()].map(f => ({ evidenceId: f.id, eventId: f.statusEventId })))) fail('inputs evidence snapshot')

  const document = d as unknown as Scope12ReportDocumentV1
  validateChangeLog(d.changeLog, document)
  return document
}
