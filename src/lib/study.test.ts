import { describe, expect, it } from 'vitest'
import { DAY, isDue, schedule } from './srs'
import { search, tokens } from './search'
import { buildExam, grade, totals, weakQuestions } from './exam'
import { QUESTIONS, isEssay, questionById } from '../data/questions'
import { initial, sanitize } from './store'
import type { ExamConfig, Question } from '../data/types'

const cfg = (p: Partial<ExamConfig> = {}): ExamConfig => ({
  kind: 'x',
  title: '',
  count: 12,
  courses: [],
  topics: [],
  types: [],
  difficulties: [],
  minutes: 0,
  mode: 'exam',
  ...p,
})
const right = (q: Question) =>
  q.options
    ? q.answer!
    : q.pairs
      ? q.pairs.map((_, i) => i)
      : q.type === 'calc'
        ? String(q.value)
        : (q.accept?.[0] ?? 'essay')

describe('spaced repetition', () => {
  it('grows intervals and resets on again', () => {
    const a = schedule(undefined, 'medium', 0)
    expect(a.ivl).toBe(2)
    const b = schedule(a, 'medium', a.due)
    expect(b.ivl).toBeGreaterThan(a.ivl)
    expect(isDue(b, a.due + DAY)).toBe(false)
    const c = schedule(b, 'again', b.due)
    expect(c.ivl).toBe(0)
    expect(isDue(c, b.due + DAY)).toBe(true)
    const o = (['hard', 'medium', 'easy', 'mastered'] as const).map(l => schedule(b, l, 0).ivl)
    expect(o).toEqual([...o].sort((x, y) => x - y))
  })
})
describe('search', () => {
  const top = (q: string, n = 6) => search(q, { limit: n }).map(r => r.doc.id)
  it('finds a term by abbreviation, full name and Arabic', () => {
    expect(top('SNR')).toContain('snr')
    expect(top('Signal to Noise Ratio')).toContain('snr')
    expect(top('نسبة الإشارة إلى الضوضاء')).toContain('snr')
    expect(top('nav')).toContain('nav')
    expect(top('Dynamic Frequency Selection')).toContain('dfs')
    expect(top('تجوال')).toContain('roaming')
    expect(top('التجوال')).toContain('roaming')
    expect(top('CSMA/CA')).toContain('csma-ca')
    expect(top('802.11h').length).toBeGreaterThan(0)
  })
  it('handles nonsense and empty', () => {
    expect(search('')).toEqual([])
    expect(search('zzqx')).toEqual([])
    expect(tokens('الإشارة')).toEqual(tokens('الاشاره'))
  })
})
describe('exams', () => {
  it('builds unique, balanced, reproducible exams', () => {
    const a = buildExam(cfg({ count: 60 }), 5)
    expect(new Set(a).size).toBe(60)
    expect(a).toEqual(buildExam(cfg({ count: 60 }), 5))
    expect(a).not.toEqual(buildExam(cfg({ count: 60 }), 6))
    for (const c of ['principles', 'concepts', 'frames'])
      expect(a.filter(i => questionById[i].course === c).length).toBe(20)
    expect(
      buildExam(cfg({ courses: ['frames'], types: ['calc'], count: 999 }), 1).every(
        i => questionById[i].type === 'calc' && questionById[i].course === 'frames',
      ),
    ).toBe(true)
  })
  it('gives full marks to every correct answer, zero to blanks, none to unassessed essays', () => {
    for (const q of QUESTIONS) {
      const g = grade(q, right(q))
      expect(g.status, q.id).toBe(isEssay(q.type) ? 'pending' : 'correct')
      expect(grade(q, null).status).toBe('blank')
      if (q.options) expect(grade(q, (q.answer! + 1) % q.options.length).score, q.id).toBe(0)
    }
  })
  it('partial credit, units, Arabic digits, rubric', () => {
    const m = QUESTIONS.find(q => q.pairs?.length === 4)!
    expect(grade(m, [0, 1, 3, 2]).score).toBe(m.points / 2)
    const c = QUESTIONS.find(q => q.value === -45)!
    expect(grade(c, '−٤٥').status).toBe('correct')
    expect(grade(c, '45').status).toBe('wrong')
    const e = QUESTIONS.find(q => q.rubric?.length === 4)!
    expect(grade(e, 'x', [true, true, false, false]).score).toBe(e.points / 2)
    const t = totals({ answers: [grade(m, [0, 1, 2, 3]), grade(e, 'x')] })
    expect(t).toMatchObject({ pct: 100, pending: 1, max: m.points })
  })
  it('weak list follows the latest result', () => {
    const q = QUESTIONS[0]
    const at = (t: number, ok: boolean) => ({
      id: '' + t,
      config: cfg(),
      startedAt: 0,
      finishedAt: t,
      seed: 1,
      answers: [grade(q, ok ? right(q) : 99)],
    })
    expect(weakQuestions([at(1, true), at(2, false)], {})).toEqual([q.id])
    expect(weakQuestions([at(1, false), at(2, true)], {})).toEqual([])
  })
})
describe('backup', () => {
  it('round-trips and rejects foreign files', () => {
    const s = { ...initial(), done: { 'p-signal': 1 } }
    expect(sanitize(JSON.parse(JSON.stringify(s)))).toEqual(s)
    expect(() => sanitize({ hello: 1 })).toThrow()
    expect(() => sanitize(null)).toThrow()
    expect(
      sanitize({ v: 1, notes: 'bad', done: [], active: {}, marks: [null, { ref: 'a', to: 'javascript:1' }] }),
    ).toEqual(initial())
  })
})
