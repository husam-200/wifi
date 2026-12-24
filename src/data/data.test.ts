import { describe, expect, it } from 'vitest'
import { QUESTIONS } from './questions'
import { LESSONS } from './lessons'
import { GLOSSARY, termById } from './glossary'
import { formulaById } from './formulas'
import { COMPARISONS } from './comparisons'
import { ASSIGNMENTS } from './assignments'
import slides from './slides.json'

const has = (c: string, n: number) => slides.some(s => s.course === c && s.n === n && !s.blank)
describe('content integrity', () => {
  it('has 300+ unique, well-formed questions of 14 types', () => {
    const by: Record<string, number> = {}
    for (const q of QUESTIONS) {
      by[q.type] = (by[q.type] ?? 0) + 1
      if (q.options) {
        expect(new Set(q.options).size, q.id).toBe(q.options.length)
        expect(q.options[q.answer!], q.id).toBeTruthy()
      }
      if (q.type === 'calc') expect(Number.isFinite(q.value) && q.tol! > 0, q.id).toBe(true)
      if (q.pairs) {
        expect(q.pairs.length).toBeGreaterThan(2)
        for (const p of q.pairs) expect(p.length, q.id).toBe(2)
      }
      for (const n of q.src.slides) expect(has(q.src.course, n), `${q.id} slide ${n}`).toBe(true)
    }
    expect(Object.keys(by).length).toBe(14)
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(300)
    expect(new Set(QUESTIONS.map(q => q.q.replace(/\s+/g, ' ').toLowerCase())).size).toBe(QUESTIONS.length)
  })
  it('lessons reference existing terms, formulas and slides', () => {
    expect(LESSONS.length).toBe(55)
    for (const l of LESSONS) {
      for (const t of l.terms) expect(termById[t], `${l.id}: ${t}`).toBeTruthy()
      for (const f of l.formulas ?? []) expect(formulaById[f], f).toBeTruthy()
      for (const s of l.src) for (const n of s.slides) expect(has(s.course, n), `${l.id} ${n}`).toBe(true)
    }
    expect(new Set(GLOSSARY.map(g => g.id)).size).toBe(GLOSSARY.length)
  })
  it('comparison rows match their columns', () => {
    expect(COMPARISONS.length).toBeGreaterThanOrEqual(27)
    for (const c of COMPARISONS) for (const r of c.rows) expect(r.length, c.id).toBe(c.items.length + 1)
    for (const a of ASSIGNMENTS) expect(has(a.src.course, a.src.slides[0])).toBe(true)
  })
})
