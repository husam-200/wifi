import type { Difficulty, Question, QType } from '../types'
import { principlesQ } from './principles'
import { conceptsQ } from './concepts'
import { framesQ } from './frames'
import { LESSONS, lessonById } from '../lessons'
import { GLOSSARY } from '../glossary'
import { COURSES } from '../courses'

export const TYPE_LABEL: Record<QType, string> = {
  mcq: 'اختيار من متعدد',
  tf: 'صح أو خطأ',
  fill: 'أكمل الفراغ',
  define: 'عرّف',
  list: 'اذكر أو عدد',
  explain: 'اشرح',
  compare: 'قارن',
  why: 'علل',
  wrong: 'صحح المصطلح',
  match: 'توصيل',
  calc: 'مسألة حسابية',
  diagram: 'تحليل رسم',
  frame: 'تحليل إطار',
  scenario: 'سيناريو',
}
export const DIFF_LABEL: Record<Difficulty, string> = { easy: 'سهل', medium: 'متوسط', hard: 'متقدم' }
export const POINTS: Record<QType, number> = {
  mcq: 1,
  tf: 1,
  fill: 1,
  wrong: 2,
  match: 2,
  calc: 2,
  diagram: 2,
  frame: 2,
  scenario: 2,
  define: 3,
  list: 3,
  why: 3,
  explain: 4,
  compare: 4,
}
export const isEssay = (t: QType) => t === 'define' || t === 'list' || t === 'explain' || t === 'compare' || t === 'why'

const chapterOf = new Map(COURSES.flatMap(c => c.chapters.flatMap(ch => ch.lessons.map(l => [l, ch.title] as const))))
export const TOPICS = COURSES.flatMap(c => c.chapters.map(ch => ({ topic: ch.title, course: c.id })))
export const lessonOfQuestion: Record<string, string> = {}

const hash = (s: string) => {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}
const DIFF: Record<string, Difficulty> = { e: 'easy', m: 'medium', h: 'hard' }

function parse(raw: string, prefix: string): Question[] {
  return raw
    .trim()
    .split('\n')
    .map((line, i) => {
      const [lesson, type, d, q, ans, explain, slide] = line.split('|') as [
        string,
        QType,
        string,
        string,
        string,
        string,
        string,
      ]
      const l = lessonById[lesson]
      const id = `${prefix}${i + 1}`
      if (!l || !DIFF[d] || !POINTS[type] || !explain || !Number(slide)) throw new Error(`Bad question ${id}: ${line}`)
      lessonOfQuestion[id] = lesson
      const base: Question = {
        id,
        type,
        topic: chapterOf.get(lesson)!,
        course: l.course,
        difficulty: DIFF[d],
        q,
        points: POINTS[type],
        src: { course: l.course, slides: [Number(slide)] },
        explain,
      }
      const parts = ans.split(';;')
      if (type === 'tf') return { ...base, options: ['صح', 'خطأ'], answer: ans === 'T' ? 0 : 1 }
      if (type === 'fill' || type === 'wrong') return { ...base, accept: parts }
      if (type === 'calc') {
        const [v, tol, unit] = ans.split('~')
        return { ...base, value: Number(v), tol: Number(tol), unit }
      }
      if (type === 'match') return { ...base, pairs: parts.map(p => p.split('=') as [string, string]) }
      if (isEssay(type)) {
        const [model, rubric] = ans.split('##')
        return { ...base, model, rubric: rubric.split(';;') }
      }
      // Rotate options so the correct answer is spread over all positions but stays stable between visits.
      const k = hash(id + q) % parts.length
      return {
        ...base,
        options: [...parts.slice(parts.length - k), ...parts.slice(0, parts.length - k)],
        answer: k,
        slideImage: type === 'diagram' || (type === 'frame' && q.includes('الشريحة')),
      }
    })
}

/** Terms whose definition is already asked by a lesson's model question. */
const ASKED = new Set([
  'frequency',
  'channel',
  'rssi',
  'bss',
  'ds',
  'ess',
  'ibss',
  'mesh',
  'client-mode',
  'aci',
  'time-domain',
  'freq-domain',
  'msdu',
  'mpdu',
  'ssid',
  'bssid',
  'client-bridged',
  'passive-scan',
  'active-scan',
  'regulatory',
  'etsi',
  'cts',
  'ack',
  'decibel',
  'cell',
  'fcc',
  'itu-r',
  'tx-power',
  'load-balancing',
  'data-frame',
])
const defineQs: Question[] = GLOSSARY.filter(t => !t.extra && !ASKED.has(t.id)).map(t => {
  const id = `D-${t.id}`
  lessonOfQuestion[id] = t.lesson
  const l = lessonById[t.lesson]
  return {
    id,
    type: 'define',
    topic: t.category,
    course: l.course,
    difficulty: 'easy',
    q: `Define: ${t.en}${t.abbr ? ` (${t.abbr})` : ''}.`,
    ar: `عرّف: ${t.ar}`,
    points: POINTS.define,
    src: t.src,
    model: t.def,
    rubric: ['المعنى الأساسي مطابق للتعريف', 'الوظيفة أو الشرط المميز مذكور', 'المصطلحات الإنجليزية صحيحة'],
    explain: `${t.simple} مثال: ${t.example}.`,
  }
})
const kind = (q: string): QType =>
  /^(Compare|Differentiate)/.test(q)
    ? 'compare'
    : /[Ww]hy|Justify/.test(q)
      ? 'why'
      : /^(List|Order|Name)/.test(q)
        ? 'list'
        : 'explain'
const modelQs: Question[] = LESSONS.map(l => {
  const id = `M-${l.id}`
  lessonOfQuestion[id] = l.id
  const type = kind(l.model.q)
  return {
    id,
    type,
    topic: chapterOf.get(l.id)!,
    course: l.course,
    difficulty: 'medium',
    q: l.model.q,
    ar: l.titleAr,
    points: POINTS[type],
    src: l.src[0],
    model: l.model.a,
    rubric: [
      'الفكرة الأساسية صحيحة',
      'كل العناصر المطلوبة في السؤال مذكورة',
      'التعليل أو المثال صحيح',
      'المصطلحات الإنجليزية صحيحة',
    ],
    explain: l.summary,
  }
})
export const QUESTIONS: Question[] = [
  ...parse(principlesQ, 'P'),
  ...parse(conceptsQ, 'C'),
  ...parse(framesQ, 'F'),
  ...defineQs,
  ...modelQs,
]
export const questionById = Object.fromEntries(QUESTIONS.map(q => [q.id, q])) as Record<string, Question>
