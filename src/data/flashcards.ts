import type { Flashcard } from './types'
import { GLOSSARY } from './glossary'
import { FORMULAS } from './formulas'
import { lessonById } from './lessons'

export const FLASHCARDS: Flashcard[] = [
  ...GLOSSARY.map(t => ({
    id: `t-${t.id}`,
    course: lessonById[t.lesson].course,
    topic: t.category,
    front: t.abbr ?? t.en,
    sub: t.abbr ? 'ما الاسم الكامل والمعنى؟' : 'عرّف المصطلح',
    back: { def: (t.abbr ? `${t.en}: ` : '') + t.def, ar: t.ar, simple: t.simple, example: t.example },
    src: t.src,
  })),
  ...FORMULAS.map(f => ({
    id: `f-${f.id}`,
    course: lessonById[f.lesson].course,
    topic: 'القوانين',
    front: f.name,
    sub: 'اكتب القانون ووحداته',
    back: {
      def: f.tex.map(x => `$${x}$`).join('  '),
      ar: f.when,
      simple: f.steps.join(' '),
      example: `${f.example.problem} ⇐ ${f.example.solution.at(-1)}`,
    },
    src: f.src!,
  })),
]
