import type { CourseId, Slide } from '../data/types'
import slidesJson from '../data/slides.json'
import { LESSONS } from '../data/lessons'
import { GLOSSARY } from '../data/glossary'
import { FORMULAS } from '../data/formulas'
import { COMPARISONS } from '../data/comparisons'
import { QUESTIONS } from '../data/questions'
import { ASSIGNMENTS } from '../data/assignments'

export const SLIDES = slidesJson as unknown as Slide[]
export const slidesOf = (c: CourseId) => SLIDES.filter(s => s.course === c)

/** Arabic + Latin normalisation: diacritics, hamza forms, taa marbuta, tatweel, definite article handled in tokens. */
export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u064b-\u065f\u0670\u0640\u0300-\u036f\u200e\u200f]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[‐-–—]/g, '-')
export const tokens = (s: string) =>
  (norm(s).match(/[a-z0-9.+/]+(?:-[a-z0-9]+)*|[\u0621-\u064a]+/g) ?? [])
    .map(t => t.replace(/^[./]+|[./]+$/g, ''))
    .map(t => (/^[\u0621-\u064a]/.test(t) && t.length > 4 ? t.replace(/^(وال|بال|كال|فال|لل|ال)/, '') : t))
    .filter(Boolean)

export type Kind = 'lesson' | 'term' | 'slide' | 'formula' | 'comparison' | 'question' | 'assignment' | 'page'
export const KIND_LABEL: Record<Kind, string> = {
  lesson: 'درس',
  term: 'مصطلح',
  slide: 'شريحة',
  formula: 'قانون',
  comparison: 'مقارنة',
  question: 'سؤال',
  assignment: 'تكليف',
  page: 'صفحة',
}
export interface Doc {
  kind: Kind
  id: string
  title: string
  sub: string
  to: string
  key: string
  body: string
  keyT: Set<string>
  bodyT: Set<string>
}

const strip = (s: string) => s.replace(/[*$]/g, '')
const PAGES: [string, string, string][] = [
  ['مختبر RF', '/lab/signal', 'محاكي الموجة اشارة waves simulator'],
  ['محاكي SNR', '/lab/snr', 'noise rssi ضوضاء'],
  ['محاكي التداخل', '/lab/interference', 'constructive destructive phase'],
  ['مختبر القنوات', '/lab/channels', 'channel planning aci cci unii dfs تخطيط'],
  ['محاكي التغطية', '/lab/coverage', 'coverage distance'],
  ['مختبر الطوبولوجيا', '/lab/topology', 'roaming mesh modes bss ess'],
  ['محاكي البروتوكولات', '/lab/protocols', 'csma/ca rts/cts nav fragmentation scan'],
  ['محلل الإطارات', '/analyzer', 'wireshark hex frame packet pcap'],
  ['الحاسبات والقوانين', '/formulas', 'calculator dbm حاسبة'],
  ['الاختبارات', '/exams', 'exam quiz اختبار امتحان'],
  ['بطاقات المراجعة', '/flashcards', 'flashcards spaced repetition'],
  ['تقدمي', '/progress', 'progress analytics احصائيات'],
]
const mk = (d: Omit<Doc, 'keyT' | 'bodyT'>): Doc => ({
  ...d,
  keyT: new Set(tokens(d.key)),
  bodyT: new Set(tokens(d.body)),
})
export const DOCS: Doc[] = [
  ...PAGES.map(([t, to, k]) => mk({ kind: 'page', id: to, title: t, sub: 'أداة', to, key: `${t} ${k}`, body: '' })),
  ...GLOSSARY.map(t =>
    mk({
      kind: 'term',
      id: t.id,
      title: t.abbr ? `${t.abbr} — ${t.en}` : t.en,
      sub: t.ar,
      to: `/library?t=${t.id}`,
      key: `${t.en} ${t.abbr ?? ''} ${t.ar}`,
      body: `${t.def} ${t.simple} ${t.example}`,
    }),
  ),
  ...LESSONS.map(l =>
    mk({
      kind: 'lesson',
      id: l.id,
      title: l.titleAr,
      sub: l.titleEn,
      to: `/lesson/${l.id}`,
      key: `${l.titleAr} ${l.titleEn}`,
      body: strip(
        [
          l.simple,
          l.academic.join(' '),
          l.summary,
          l.definitions.map(d => d.en + ' ' + d.ar).join(' '),
          l.how.join(' '),
          l.mistakes.join(' '),
          l.terms.join(' '),
        ].join(' '),
      ),
    }),
  ),
  ...FORMULAS.map(f =>
    mk({
      kind: 'formula',
      id: f.id,
      title: f.name,
      sub: f.when,
      to: `/formulas?f=${f.id}`,
      key: `${f.name} ${f.id} قانون حساب`,
      body: f.symbols.flat().join(' ') + ' ' + f.steps.join(' '),
    }),
  ),
  ...COMPARISONS.map(c =>
    mk({
      kind: 'comparison',
      id: c.id,
      title: c.title,
      sub: 'مقارنة',
      to: `/compare?c=${c.id}`,
      key: c.title + ' ' + c.items.join(' '),
      body: c.rows.flat().join(' '),
    }),
  ),
  ...ASSIGNMENTS.map(a =>
    mk({
      kind: 'assignment',
      id: a.id,
      title: a.q,
      sub: a.ar,
      to: `/assignments?a=${a.id}`,
      key: a.q + ' ' + a.ar,
      body: a.concepts.join(' '),
    }),
  ),
  ...SLIDES.filter(s => !s.blank).map(s =>
    mk({
      kind: 'slide',
      id: `${s.course}/${s.n}`,
      title: s.title || `شريحة ${s.n}`,
      sub: `WiFi ${s.course[0].toUpperCase()}${s.course.slice(1)} — شريحة ${s.n}`,
      to: `/slides/${s.course}/${s.n}`,
      key: s.title,
      body: s.text.join(' ') + ' ' + s.tables.flat(2).join(' ') + ' ' + s.notes,
    }),
  ),
  ...QUESTIONS.map(q =>
    mk({
      kind: 'question',
      id: q.id,
      title: q.q,
      sub: q.topic,
      to: `/bank?q=${q.id}`,
      key: '',
      body: `${q.q} ${q.ar ?? ''}`,
    }),
  ),
]
const BOOST: Record<Kind, number> = {
  term: 1.35,
  lesson: 1.3,
  formula: 1.15,
  comparison: 1.1,
  page: 1.2,
  assignment: 1,
  slide: 0.9,
  question: 0.6,
}

/** Ranked search: exact token > prefix > substring, titles over body. Every query word must match unless `any`. */
export function search(
  q: string,
  opts: { limit?: number; kinds?: Kind[]; any?: boolean } = {},
): { doc: Doc; score: number }[] {
  const qt = [...new Set(tokens(q))]
  if (!qt.length) return []
  const nq = norm(q).trim()
  const out: { doc: Doc; score: number }[] = []
  for (const doc of DOCS) {
    if (opts.kinds && !opts.kinds.includes(doc.kind)) continue
    let score = 0,
      hit = 0
    for (const t of qt) {
      let s = 0
      if (doc.keyT.has(t)) s = 10
      else if (t.length > 1 && [...doc.keyT].some(k => k.startsWith(t))) s = 6
      else if (doc.bodyT.has(t)) s = 3
      else if (t.length > 2 && [...doc.bodyT].some(k => k.startsWith(t))) s = 1.5
      if (s) hit++
      score += s
    }
    if (!hit || (!opts.any && hit < qt.length)) continue
    const k = norm(doc.key)
    if (nq.length > 2 && k.includes(nq)) score += 6
    score = score * BOOST[doc.kind] * (hit / qt.length) - Math.min(2, doc.keyT.size * 0.08)
    out.push({ doc, score })
  }
  return out.sort((a, b) => b.score - a.score).slice(0, opts.limit ?? 30)
}
