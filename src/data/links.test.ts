import { describe, expect, it } from 'vitest'
import lab from '../pages/Lab.tsx?raw'
import topo from '../labs/Topology.tsx?raw'
import proto from '../labs/Protocols.tsx?raw'
import calcs from '../pages/Formulas.tsx?raw'
import { LESSONS, lessonById } from './lessons'
import { COURSES } from './courses'
import { FORMULAS, formulaById } from './formulas'
import { COMPARISONS } from './comparisons'
import { ASSIGNMENTS } from './assignments'
import { FULL_MAP, mindToText } from './mindmaps'
import { FLASHCARDS } from './flashcards'
import { QUESTIONS, isEssay, lessonOfQuestion } from './questions'
import { DIAGRAM_IDS } from '../components/Diagram'
import { SAMPLES } from '../lib/frames'
import { buildFinal } from '../pages/Final'
import { questionById } from './questions'

describe('cross references', () => {
  it('courses, diagrams and simulator links resolve', () => {
    const ids = COURSES.flatMap(c => c.chapters.flatMap(x => x.lessons))
    expect([...ids].sort()).toEqual(LESSONS.map(l => l.id).sort())
    for (const l of LESSONS) {
      if (l.diagram) expect(DIAGRAM_IDS, l.id).toContain(l.diagram)
      if (!l.sim) continue
      const u = new URL(l.sim.to, 'http://x'),
        p = u.pathname.split('/')
      if (p[1] === 'lab') {
        expect(lab, l.sim.to).toContain(`['${p[2]}'`)
        for (const k of ['t', 'm'])
          if (u.searchParams.get(k)) expect(topo, l.sim.to).toContain(`id: '${u.searchParams.get(k)}'`)
        if (u.searchParams.get('s')) expect(proto).toContain(`id: '${u.searchParams.get('s')}'`)
      } else if (p[1] === 'formulas') expect(formulaById[u.searchParams.get('f')!], l.sim.to).toBeTruthy()
      else {
        expect(p[1]).toBe('analyzer')
        const f = u.searchParams.get('f')
        if (f)
          expect(
            SAMPLES.some(s => s.id === f),
            f,
          ).toBe(true)
      }
    }
  })
  it('formulas, comparisons and assignments belong to lessons and have calculators', () => {
    for (const x of [...FORMULAS, ...COMPARISONS, ...ASSIGNMENTS]) expect(lessonById[x.lesson], x.id).toBeTruthy()
    for (const f of FORMULAS) expect(calcs, f.id).toContain(`\n  ${f.id}: [`)
  })
  it('maps and cards load with unique ids', () => {
    expect(mindToText(FULL_MAP).split('\n').length).toBeGreaterThan(200)
    expect(new Set(FLASHCARDS.map(c => c.id)).size).toBe(FLASHCARDS.length)
  })
  it('every lesson has an objective check question', () => {
    const missing = LESSONS.filter(l => !QUESTIONS.some(q => lessonOfQuestion[q.id] === l.id && !isEssay(q.type))).map(
      l => l.id,
    )
    expect(missing).toEqual([])
  })
  it('final exam has 40 unique questions from all lectures', () => {
    for (let s = 1; s < 30; s++) {
      const ids = buildFinal(s)
      expect(new Set(ids).size).toBe(40)
      const by = ids.reduce<Record<string, number>>((a, i) => {
        const c = questionById[i].course
        a[c] = (a[c] ?? 0) + 1
        return a
      }, {})
      for (const c of COURSES) expect(by[c.id]).toBeGreaterThanOrEqual(9)
    }
  })
})
