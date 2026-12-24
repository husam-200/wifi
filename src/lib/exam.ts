import type { AnswerValue, ExamAttempt, ExamConfig, Question, StudentAnswer } from '../data/types'
import { QUESTIONS, isEssay, questionById } from '../data/questions'
import { norm } from './search'
import { parseNumber } from './calc'

export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function shuffle<T>(a: T[], r: () => number): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

const pool = (c: ExamConfig) =>
  QUESTIONS.filter(
    q =>
      (!c.courses.length || c.courses.includes(q.course)) &&
      (!c.topics.length || c.topics.includes(q.topic)) &&
      (!c.types.length || c.types.includes(q.type)) &&
      (!c.difficulties.length || c.difficulties.includes(q.difficulty)),
  )
export const poolSize = (c: ExamConfig) => pool(c).length

/** Pick questions spread evenly over courses and then topics, so no lecture dominates. */
export function buildExam(c: ExamConfig, seed: number): string[] {
  const r = rng(seed)
  const groups = new Map<string, Map<string, Question[]>>()
  for (const q of shuffle(pool(c), r)) {
    const g = groups.get(q.course) ?? groups.set(q.course, new Map()).get(q.course)!
    ;(g.get(q.topic) ?? g.set(q.topic, []).get(q.topic)!).push(q)
  }
  const picked: Question[] = []
  const courses = [...groups.values()].map(g => shuffle([...g.values()], r))
  let turn = 0
  while (picked.length < c.count && courses.some(t => t.some(x => x.length))) {
    const topics = courses[turn++ % courses.length].filter(x => x.length)
    if (!topics.length) continue
    topics.sort(
      (a, b) => picked.filter(p => p.topic === a[0].topic).length - picked.filter(p => p.topic === b[0].topic).length,
    )
    picked.push(topics[0].pop()!)
  }
  // Objective questions first, essays last — like a printed exam.
  return shuffle(picked, r)
    .sort((a, b) => Number(isEssay(a.type)) - Number(isEssay(b.type)))
    .map(q => q.id)
}

const clean = (s: string) => norm(s).replace(/[^\p{L}\p{N}]+/gu, '')
export const matchOrder = (q: Question) =>
  shuffle(
    q.pairs!.map((_, i) => i),
    rng([...q.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)),
  )

export function grade(q: Question, v: AnswerValue | undefined, rubric?: boolean[]): StudentAnswer {
  const base = { qid: q.id, value: v ?? null, max: q.points }
  const blank =
    v === undefined || v === null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && v.every(x => x < 0))
  if (blank) return { ...base, score: 0, status: 'blank' }
  if (isEssay(q.type)) {
    // Essays are never auto-scored: the student compares with the model answer and ticks the rubric.
    if (!rubric) return { ...base, score: 0, status: 'pending' }
    const score = Math.round((rubric.filter(Boolean).length / q.rubric!.length) * q.points * 100) / 100
    return { ...base, score, rubric, status: score >= q.points ? 'correct' : score > 0 ? 'partial' : 'wrong' }
  }
  let f = 0
  if (q.options) f = v === q.answer ? 1 : 0
  else if (q.pairs) f = Array.isArray(v) ? q.pairs.filter((_, i) => v[i] === i).length / q.pairs.length : 0
  else if (q.type === 'calc') {
    const n = parseNumber(String(v))
    f = n !== null && Math.abs(n - q.value!) <= q.tol! + 1e-9 ? 1 : 0
  } else f = q.accept!.some(a => clean(a) === clean(String(v))) ? 1 : 0
  const score = Math.round(f * q.points * 100) / 100
  return { ...base, score, status: f === 1 ? 'correct' : f > 0 ? 'partial' : 'wrong' }
}

/** Totals count only graded answers; pending essays are reported separately. */
export function totals(a: Pick<ExamAttempt, 'answers'>) {
  const graded = a.answers.filter(x => x.status !== 'pending')
  const score = Math.round(graded.reduce((s, x) => s + x.score, 0) * 100) / 100,
    max = graded.reduce((s, x) => s + x.max, 0)
  return {
    score,
    max,
    pct: max ? Math.round((score / max) * 100) : 0,
    pending: a.answers.length - graded.length,
    correct: graded.filter(x => x.status === 'correct').length,
    blank: graded.filter(x => x.status === 'blank').length,
  }
}

export interface TopicStat {
  topic: string
  course: string
  score: number
  max: number
  n: number
  pct: number
}
export function topicStats(
  attempts: ExamAttempt[],
  practice: Record<string, { ok: number; bad: number }>,
): TopicStat[] {
  const m = new Map<string, TopicStat>()
  const add = (q: Question | undefined, s: number, max: number, n: number) => {
    if (!q || !max) return
    const t = m.get(q.topic) ?? { topic: q.topic, course: q.course, score: 0, max: 0, n: 0, pct: 0 }
    t.score += s
    t.max += max
    t.n += n
    m.set(q.topic, t)
  }
  for (const a of attempts)
    for (const x of a.answers) if (x.status !== 'pending') add(questionById[x.qid], x.score, x.max, 1)
  for (const [id, p] of Object.entries(practice)) add(questionById[id], p.ok, p.ok + p.bad, p.ok + p.bad)
  return [...m.values()].map(t => ({ ...t, pct: Math.round((t.score / t.max) * 100) })).sort((a, b) => a.pct - b.pct)
}
/** Question ids the student got wrong last time they met them. */
export function weakQuestions(
  attempts: ExamAttempt[],
  practice: Record<string, { ok: number; bad: number; t: number }>,
): string[] {
  const last = new Map<string, { t: number; bad: boolean }>()
  const put = (id: string, t: number, bad: boolean) => {
    const o = last.get(id)
    if (!o || t >= o.t) last.set(id, { t, bad })
  }
  for (const a of attempts)
    for (const x of a.answers) if (x.status !== 'pending') put(x.qid, a.finishedAt, x.status !== 'correct')
  for (const [id, p] of Object.entries(practice))
    if (p.bad > p.ok) put(id, p.t, true)
    else put(id, p.t, false)
  return [...last].filter(([id, v]) => v.bad && questionById[id]).map(([id]) => id)
}
