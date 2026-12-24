import { describe, expect, it } from 'vitest'
import * as K from './calc'
import { SAMPLES, crc32, dissect, parseCapture, parseHex, type Field } from './frames'
import { CH24, CH5, overlapMHz, relation } from './channels'

describe('calculators (acceptance criteria)', () => {
  it('1 µs → 1 MHz', () => expect(K.freqFromPeriod(1e-6)).toBeCloseTo(1e6))
  it('2.4 GHz @ 3e8 → 0.125 m', () => expect(K.wavelength(3e8, 2.4e9)).toBeCloseTo(0.125, 10))
  it('SNR −54 / −90 → 36 dB', () => expect(K.snr(-54, -90)).toBe(36))
  it('lecture link budget → −45 dBm', () =>
    expect(K.linkBudget({ tx: 20, txGain: 4, rxGain: 4, cable: 4, path: 69, extra: 0 })).toBe(-45))
  it('100 TU → 102.4 ms', () => expect(K.tuToMs(100)).toBeCloseTo(102.4))
  it('102 TU → 104.448 ms (slide 16)', () => expect(K.tuToMs(102)).toBeCloseTo(104.448))
  it('dBm conversions', () => {
    expect(K.mwToDbm(100)).toBe(20)
    expect(K.dbmToMw(-30)).toBeCloseTo(0.001)
    expect(K.dbwToDbm(0)).toBe(30)
  })
  it('RTS/CTS durations', () => {
    const t = { sifs: 10, cts: 30, data: 200, ack: 30 }
    expect(K.rtsDuration(t)).toBe(290)
    expect(K.ctsDuration(t)).toBe(250)
  })
  it('airtime 1024 B @ 1 Mbps', () => expect(K.airtimeUs(1024, 1)).toBe(8192))
  it('superposition', () => {
    expect(K.superpose(1, 1, 0).amplitude).toBeCloseTo(2)
    expect(K.superpose(1, 1, 180).amplitude).toBeCloseTo(0)
  })
  it('parses localized numbers', () => {
    expect(K.parseNumber('−٥٤')).toBe(-54)
    expect(K.parseNumber('1e-6')).toBe(1e-6)
    expect(K.parseNumber('abc')).toBeNull()
    expect(K.parseNumber('')).toBeNull()
  })
})

describe('channels', () => {
  it('center frequencies match slides 5 and 12', () => {
    expect(CH24[5]).toEqual({ n: 6, f: 2437 })
    expect(CH24[13].f).toBe(2484)
    expect(CH5.find(c => c.n === 36)!.f).toBe(5180)
    expect(CH5.length).toBe(25)
    expect(CH5.filter(c => !c.dfs).length).toBe(9)
  })
  it('1/6/11 do not overlap, 1/3 is ACI, 6/6 is CCI', () => {
    expect(relation(1, 6, 22)).toBe('none')
    expect(relation(6, 11, 22)).toBe('none')
    expect(relation(1, 3)).toBe('aci')
    expect(relation(6, 6)).toBe('cci')
    expect(overlapMHz(1, 2)).toBe(15)
  })
})

const flat = (f: Field[]): Field[] => f.flatMap(x => [x, ...flat(x.children ?? [])])
describe('frames', () => {
  it('crc32 check value', () => expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926))
  it('reproduces the FCS printed on slide 17', () => {
    const f = dissect(SAMPLES.find(s => s.id === 'auth')!.bytes)
    expect(f.fields.at(-1)!.value).toContain('0x144184ca')
  })
  it('every sample decodes with a good FCS, no undecoded bytes and in-range fields', () => {
    for (const s of SAMPLES) {
      const f = dissect(s.bytes),
        all = flat(f.fields)
      expect(f.fcs, s.id).toBe('good')
      expect(
        all.some(x => x.key === 'undecoded'),
        s.id,
      ).toBe(false)
      for (const x of all) expect(x.start + x.len, `${s.id}/${x.key}`).toBeLessThanOrEqual(s.bytes.length)
      expect(
        f.fields.reduce((n, x) => n + x.len, 0),
        s.id,
      ).toBe(s.bytes.length)
    }
  })
  it('lecture values', () => {
    const b = dissect(SAMPLES[0].bytes),
      v = (k: string) => flat(b.fields).find(x => x.key === k)!.value
    expect(b.seq).toBe(3632)
    expect(v('ssid')).toBe('Taynouse')
    expect(v('timestamp')).toBe('316618342401 µs')
    expect(v('interval')).toContain('102.4')
    expect(v('cap')).toBe('0x1431')
    const w = flat(dissect(SAMPLES[1].bytes).fields)
      .filter(x => x.key === 'ac')
      .map(x => x.value)
    expect(w[0]).toContain('AIFSN 3, ECWmin/max 4/10 (CW 15/1023), TXOP 0')
    expect(w[2]).toContain('AIFSN 2, ECWmin/max 3/4 (CW 7/15), TXOP 94')
    expect(w[3]).toContain('ECWmin/max 2/3 (CW 3/7), TXOP 47')
  })
  it('detects corruption', () => {
    const b = SAMPLES[0].bytes.slice()
    b[40] ^= 1
    expect(dissect(b, 'present').fcs).toBe('bad')
  })
  it('rejects bad hex and truncated frames', () => {
    expect(() => parseHex('zz')).toThrow()
    expect(() => dissect(parseHex('80000000'))).toThrow()
    expect(() => dissect(SAMPLES[0].bytes.slice(0, 30), 'absent')).toThrow()
  })
  it('reads pcap (105) and pcapng (127 radiotap + FCS)', () => {
    const d = SAMPLES[7].bytes,
      p = new Uint8Array(40 + d.length),
      v = new DataView(p.buffer)
    v.setUint32(0, 0xa1b2c3d4, true)
    v.setUint32(20, 105, true)
    v.setUint32(32, d.length, true)
    v.setUint32(36, d.length, true)
    p.set(d, 40)
    expect(parseCapture(p.buffer).frames[0].name).toBe('RTS')
    const rt = [0, 0, 9, 0, 2, 0, 0, 0, 0x10],
      pk = [...rt, ...d],
      pad = (4 - (pk.length % 4)) % 4,
      n = new Uint8Array(28 + 20 + 32 + pk.length + pad),
      w = new DataView(n.buffer)
    w.setUint32(0, 0x0a0d0d0a, true)
    w.setUint32(4, 28, true)
    w.setUint32(8, 0x1a2b3c4d, true)
    w.setUint32(28, 1, true)
    w.setUint32(32, 20, true)
    w.setUint16(36, 127, true)
    w.setUint32(48, 6, true)
    w.setUint32(52, 32 + pk.length + pad, true)
    w.setUint32(68, pk.length, true)
    n.set(pk, 76)
    const r = parseCapture(n.buffer)
    expect(r.frames[0].name).toBe('RTS')
    expect(r.frames[0].fcs).toBe('good')
    v.setUint32(20, 1, true)
    expect(() => parseCapture(p.buffer)).toThrow(/802\.11/)
  })
})
