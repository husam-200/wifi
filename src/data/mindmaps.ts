import type { MindNode } from './types'
import { COURSES } from './courses'
import { lessonById } from './lessons'
import { termById } from './glossary'

export const MINDMAPS: MindNode[] = COURSES.map(c => ({
  id: c.id,
  label: c.titleEn,
  ar: c.titleAr,
  children: c.chapters.map(ch => ({
    id: ch.id,
    label: ch.titleEn,
    ar: ch.title,
    children: ch.lessons.map(l => ({
      id: l,
      label: lessonById[l].titleEn,
      ar: lessonById[l].titleAr,
      lesson: l,
      children: lessonById[l].terms.map(t => ({
        id: `${l}/${t}`,
        label: termById[t].abbr ?? termById[t].en,
        ar: termById[t].ar,
        term: t,
      })),
    })),
  })),
}))
export const FULL_MAP: MindNode = { id: 'all', label: 'Wireless Networks', ar: 'المقرر كاملًا', children: MINDMAPS }

export const mindToText = (n: MindNode, d = 0): string =>
  `${'  '.repeat(d)}- ${n.label}${n.ar ? ` (${n.ar})` : ''}\n${(n.children ?? []).map(c => mindToText(c, d + 1)).join('')}`
