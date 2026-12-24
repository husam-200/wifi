/** Channel tables taken from WiFi Concepts slides 5–8 (2.4 GHz) and 12 (5 GHz). */
export interface Channel {
  n: number
  f: number
}
export const CH24: Channel[] = [
  ...Array.from({ length: 13 }, (_, i) => ({ n: i + 1, f: 2412 + 5 * i })),
  { n: 14, f: 2484 },
]

export interface Ch5 extends Channel {
  band: 'UNII-1' | 'UNII-2a' | 'UNII-2c' | 'UNII-3'
  dfs: boolean
  tdwr?: boolean
}
const mk = (ns: number[], band: Ch5['band'], dfs: boolean): Ch5[] =>
  ns.map(n => ({ n, f: 5000 + 5 * n, band, dfs, tdwr: [120, 124, 128].includes(n) }))
export const CH5: Ch5[] = [
  ...mk([36, 40, 44, 48], 'UNII-1', false),
  ...mk([52, 56, 60, 64], 'UNII-2a', true),
  ...mk([100, 104, 108, 112, 116, 120, 124, 128, 132, 136, 140, 144], 'UNII-2c', true),
  ...mk([149, 153, 157, 161, 165], 'UNII-3', false),
]
export const WIDE: Record<number, Record<number, number[]>> = {
  40: Object.fromEntries([38, 46, 54, 62, 102, 110, 118, 126, 134, 142, 151, 159].map(c => [c, [c - 2, c + 2]])),
  80: Object.fromEntries([42, 58, 106, 122, 138, 155].map(c => [c, [c - 6, c - 2, c + 2, c + 6]])),
  160: Object.fromEntries([50, 114].map(c => [c, [-14, -10, -6, -2, 2, 6, 10, 14].map(d => c + d)])),
}
export type Relation = 'cci' | 'aci' | 'none'
export const freqOf = (n: number) => (CH24.find(c => c.n === n) ?? CH5.find(c => c.n === n))?.f ?? 0
/** Spectrum overlap in MHz between two channels of the given widths. */
export function overlapMHz(a: number, b: number, wa = 20, wb = 20): number {
  const fa = freqOf(a),
    fb = freqOf(b)
  return Math.max(0, Math.min(fa + wa / 2, fb + wb / 2) - Math.max(fa - wa / 2, fb - wb / 2))
}
export function relation(a: number, b: number, width = 20): Relation {
  if (a === b) return 'cci'
  return overlapMHz(a, b, width, width) > 0 ? 'aci' : 'none'
}
export interface APNode {
  id: string
  name: string
  x: number
  y: number
  r: number
  ch: number
}
export interface Conflict {
  a: string
  b: string
  rel: Relation
  coverage: boolean
}
export function conflicts(aps: APNode[], width = 20): Conflict[] {
  const out: Conflict[] = []
  for (let i = 0; i < aps.length; i++)
    for (let j = i + 1; j < aps.length; j++) {
      const a = aps[i],
        b = aps[j]
      out.push({
        a: a.id,
        b: b.id,
        rel: relation(a.ch, b.ch, width),
        coverage: Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r,
      })
    }
  return out
}
