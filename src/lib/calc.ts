/** Pure calculation functions used by calculators, simulators, exercises and tests. */
export const C_AIR = 3e8

export const FREQ_UNITS: Record<string, number> = { Hz: 1, kHz: 1e3, MHz: 1e6, GHz: 1e9 }
export const TIME_UNITS: Record<string, number> = { s: 1, ms: 1e-3, µs: 1e-6, ns: 1e-9 }
export const LEN_UNITS: Record<string, number> = { m: 1, cm: 1e-2, mm: 1e-3 }

export const freqFromPeriod = (t: number) => 1 / t
export const periodFromFreq = (f: number) => 1 / f
export const wavelength = (v: number, f: number) => v / f
export const wavelengthFromPeriod = (v: number, t: number) => v * t

export const ratioToDb = (p1: number, p0: number) => 10 * Math.log10(p1 / p0)
export const dbToRatio = (db: number) => 10 ** (db / 10)
export const mwToDbm = (mw: number) => 10 * Math.log10(mw)
export const dbmToMw = (dbm: number) => 10 ** (dbm / 10)
export const wToDbw = (w: number) => 10 * Math.log10(w)
export const dbwToDbm = (dbw: number) => dbw + 30
export const dbmToDbw = (dbm: number) => dbm - 30
export const snr = (rssi: number, noise: number) => rssi - noise
export const sensitivityMargin = (rssi: number, sens: number) => rssi - sens

export interface LinkBudget {
  tx: number
  txGain: number
  rxGain: number
  cable: number
  path: number
  extra: number
}
export const linkBudget = (b: LinkBudget) => b.tx + b.txGain + b.rxGain - b.cable - b.path - b.extra

/** Ideal payload transmission time in µs: bits / Mbps. */
export const airtimeUs = (bytes: number, mbps: number) => (bytes * 8) / mbps
export const tuToMs = (tu: number) => (tu * 1024) / 1000
export const msToTu = (ms: number) => (ms * 1000) / 1024

export const rtsDuration = (t: { sifs: number; cts: number; data: number; ack: number }) =>
  t.cts + 3 * t.sifs + t.data + t.ack
export const ctsDuration = (t: { sifs: number; cts: number; data: number; ack: number }) =>
  rtsDuration(t) - t.cts - t.sifs

/** Free-space path loss in dB (enrichment: not in the lecture). d in metres, f in Hz. */
export const fspl = (d: number, f: number) =>
  20 * Math.log10(d) + 20 * Math.log10(f) + 20 * Math.log10((4 * Math.PI) / C_AIR)

/** Amplitude and phase of a1·sin(x) + a2·sin(x+phase). */
export function superpose(a1: number, a2: number, phaseDeg: number) {
  const p = (phaseDeg * Math.PI) / 180
  const re = a1 + a2 * Math.cos(p),
    im = a2 * Math.sin(p)
  return { amplitude: Math.hypot(re, im), phase: Math.atan2(im, re) }
}
export function interferenceKind(phaseDeg: number): 'constructive' | 'destructive' | 'partial' {
  const p = ((phaseDeg % 360) + 360) % 360
  if (p < 1 || p > 359) return 'constructive'
  if (Math.abs(p - 180) < 1) return 'destructive'
  return 'partial'
}

/** Compact number formatting that never hides precision silently. */
export function fmt(n: number, digits = 6): string {
  if (!Number.isFinite(n)) return '—'
  if (n === 0) return '0'
  const a = Math.abs(n)
  if (a >= 1e9 || a < 1e-4) {
    const [m, e] = n.toExponential(Math.max(0, digits - 2)).split('e')
    const sup = String(Number(e))
      .split('')
      .map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)] ?? '⁻')
      .join('')
    return `${String(Number(m)).replace('-', '−')} × 10${sup}`
  }
  return String(Number(n.toPrecision(digits))).replace('-', '−')
}
export function autoUnit(v: number, units: Record<string, number>): string {
  const e = Object.entries(units).sort((a, b) => b[1] - a[1])
  const u = e.find(([, k]) => Math.abs(v) >= k * 0.9999999) ?? e[e.length - 1]
  return `${fmt(v / u[1])} ${u[0]}`
}

/** Accepts Arabic digits, unicode minus, decimal comma and scientific notation. */
export function parseNumber(s: string): number | null {
  let t = s
    .trim()
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[−–]/g, '-')
    .replace(/٫/g, '.')
    .replace(/[\s٬]/g, '')
  // "8,192" is a thousands separator; "0,125" is a decimal comma.
  t = /^[+-]?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.')
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}
