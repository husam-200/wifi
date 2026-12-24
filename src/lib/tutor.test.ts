import { describe, expect, it } from 'vitest'
import { answer, solve } from './tutor'
import { initial, type State } from './store'
import { rtsSim } from '../labs/Protocols'
import { CHALLENGES } from '../labs/Channels'
import { conflicts } from './channels'

const s = initial(),
  a = (q: string, m: Parameters<typeof answer>[1] = 'auto', st: State = s) => answer(q, m, st)
describe('local tutor', () => {
  it('solves numeric questions', () => {
    expect(solve('RSSI = -54 والضوضاء = -90')!.text).toContain('36 dB')
    expect(solve('احسب SNR اذا كانت RSSI −54 dBm و noise −65 dBm')!.text).toContain('= 11 dB')
    expect(solve('f = 2.4 GHz')!.text).toMatch(/12\.5 cm/)
    expect(solve('T = 1 µs')!.text).toContain('1 MHz')
    expect(solve('100 TU')!.text).toContain('102.4 ms')
    expect(solve('-50 dBm')!.text).toMatch(/10⁻⁵ mW/)
  })
  it('finds the right topic in Arabic and English', () => {
    expect(a('اشرح SNR من الصفر').lesson).toBe('p-snr')
    expect(a('ما هو التجوال؟').lesson).toBe('c-ess')
    expect(a('ما هي شبكة Mesh').lesson).toBe('c-mesh')
    expect(a('What is NAV?').lesson).toMatch(/f-(nav|rts|fragment)/)
    expect(a('قارن بين ACI وCCI').cmp).toBeTruthy()
    expect(a('قارن بين SSID وBSSID').cmp).toBe('ids')
    expect(a('ما الفرق بين RTS و CTS').cmp).toMatch(/rts/)
    expect(a('طريقة طبخ البيتزا').text).toContain('لم أجد')
  })
  it('handles commands and context', () => {
    expect(a('اشرح الشريحة 21 من Frames').src).toEqual([{ course: 'frames', slides: [21] }])
    expect(a('اختبرني في القوانين').q).toBeTruthy()
    expect(a('اشرح المحاضرة الأولى').text).toContain('WiFi Principles')
    const st = { ...s, chat: [{ role: 'wifi' as const, text: '', t: 1, lesson: 'p-snr' }] }
    expect(a('أكمل', 'auto', st).lesson).toBe('p-pathloss')
    expect(a('راجع مستواي').text).toContain('لا توجد إجابات كافية')
    expect(a('حلل الإطار Beacon').links![0].to).toBe('/analyzer?f=beacon')
  })
})
describe('simulators', () => {
  it('RTS/CTS reservation ends exactly with the ACK', () => {
    const sim = rtsSim({ sifs: 10, cts: 30, data: 200, ack: 30 }, true),
      ev = sim.steps.flatMap(x => x.ev ?? []),
      nav = ev.find(e => e.k === 'nav')!,
      ack = ev.find(e => e.l === 'ACK')!
    expect(nav.at + nav.len).toBe(ack.at + ack.len)
    expect(nav.len).toBe(250)
  })
  it('reuse challenge is solvable and starts unsolved', () => {
    const c = CHALLENGES[1],
      ch = [1, 6, 11]
    const run = (v: number[]) => {
      const x = c.aps.map((p, i) => ({ ...p, ch: v[i] }))
      return c.check(x, 22, conflicts(x, 22)).every(r => r[1])
    }
    expect(run(c.aps.map(p => p.ch))).toBe(false)
    let ok = false
    for (let i = 0; i < 729 && !ok; i++) ok = run([0, 1, 2, 3, 4, 5].map(k => ch[Math.floor(i / 3 ** k) % 3]))
    expect(ok).toBe(true)
  })
})
