export type CourseId = 'principles' | 'concepts' | 'frames'

/** Reference to the original lecture: file + original slide numbers. */
export interface Source {
  course: CourseId
  slides: number[]
}
export const P = (...slides: number[]): Source => ({ course: 'principles', slides })
export const C = (...slides: number[]): Source => ({ course: 'concepts', slides })
export const F = (...slides: number[]): Source => ({ course: 'frames', slides })

/** Origin of a piece of content — always visible to the student. */
export type ContentKind = 'lecture' | 'simple' | 'example' | 'extra' | 'assignment' | 'warning'

export interface Slide {
  course: CourseId
  n: number
  title: string
  text: string[]
  tables: string[][][]
  notes: string
  hidden: boolean
  images: number
  blank: boolean
}

export interface Chapter {
  id: string
  title: string
  titleEn: string
  lessons: string[]
}
export interface Course {
  id: CourseId
  order: number
  titleEn: string
  titleAr: string
  file: string
  desc: string
  chapters: Chapter[]
}

export interface DataTable {
  caption?: string
  head: string[]
  rows: string[][]
  kind?: ContentKind
}

export interface Lesson {
  id: string
  course: CourseId
  titleAr: string
  titleEn: string
  src: Source[]
  /** Original English wording from the slides + Arabic translation. */
  definitions: { en: string; ar: string; src?: Source }[]
  simple: string
  academic: string[]
  importance: string
  how: string[]
  daily: string
  technical: string
  formulas?: string[]
  diagram?: string
  table?: DataTable
  mistakes: string[]
  examPoints: string[]
  model: { q: string; a: string }
  summary: string
  /** Enrichment that is NOT in the lecture. */
  extra?: string[]
  /** Scientific notes where the slide is simplified or inaccurate. */
  warnings?: string[]
  terms: string[]
  sim?: { to: string; label: string }
}

export interface GlossaryTerm {
  id: string
  en: string
  abbr?: string
  ar: string
  category: string
  def: string
  simple: string
  example: string
  related: string[]
  src: Source
  lesson: string
  /** true when the definition is a linguistic/explanatory addition, not lecture wording. */
  extra?: boolean
}

export interface Formula {
  id: string
  name: string
  tex: string[]
  symbols: [string, string, string][]
  when: string
  steps: string[]
  example: { problem: string; solution: string[] }
  exercise: { problem: string; answer: string }
  src?: Source
  note?: string
  lesson: string
}

export interface Comparison {
  id: string
  title: string
  items: string[]
  rows: [string, ...string[]][]
  exam: string
  src: Source[]
  extra?: string
  lesson: string
}

export interface Assignment {
  id: string
  q: string
  ar: string
  src: Source
  concepts: string[]
  hint: string
  answer: string
  detail: string[]
  extra: string
  lesson: string
}

export type QType =
  | 'mcq'
  | 'tf'
  | 'fill'
  | 'define'
  | 'list'
  | 'explain'
  | 'compare'
  | 'why'
  | 'wrong'
  | 'match'
  | 'calc'
  | 'diagram'
  | 'frame'
  | 'scenario'
export type Difficulty = 'easy' | 'medium' | 'hard'

export interface Question {
  id: string
  type: QType
  topic: string
  course: CourseId
  difficulty: Difficulty
  q: string
  ar?: string
  points: number
  src: Source
  explain: string
  /** Choice questions (mcq/tf/diagram/frame/scenario/why). */
  options?: string[]
  answer?: number
  /** Text questions: accepted answers; the first one is shown as the model. */
  accept?: string[]
  /** Numeric questions. */
  value?: number
  tol?: number
  unit?: string
  pairs?: [string, string][]
  /** Essay: model answer + rubric items worth equal shares of the points. */
  model?: string
  rubric?: string[]
  slideImage?: boolean
}

export interface MindNode {
  id: string
  label: string
  ar?: string
  term?: string
  lesson?: string
  children?: MindNode[]
}

export type CardLevel = 'again' | 'hard' | 'medium' | 'easy' | 'mastered'
export interface Flashcard {
  id: string
  course: CourseId
  topic: string
  front: string
  sub?: string
  back: { def: string; ar: string; simple: string; example: string }
  src: Source
}

export interface ExamConfig {
  kind: string
  title: string
  count: number
  courses: CourseId[]
  topics: string[]
  types: QType[]
  difficulties: Difficulty[]
  minutes: number
  mode: 'practice' | 'exam'
}
export type AnswerValue = number | string | number[] | null
export interface ActiveExam {
  id: string
  config: ExamConfig
  questionIds: string[]
  answers: Record<string, AnswerValue>
  flagged: string[]
  revealed: string[]
  current: number
  startedAt: number
  seed: number
}
export interface StudentAnswer {
  qid: string
  value: AnswerValue
  score: number
  max: number
  status: 'correct' | 'partial' | 'wrong' | 'blank' | 'pending'
  rubric?: boolean[]
}
export interface ExamAttempt {
  id: string
  config: ExamConfig
  startedAt: number
  finishedAt: number
  answers: StudentAnswer[]
  seed: number
}
export interface Note {
  id: string
  ref: string
  title: string
  to: string
  text: string
  t: number
}
export interface Bookmark {
  ref: string
  title: string
  to: string
  kind: string
  t: number
}
export interface UserSettings {
  theme: 'dark' | 'light'
  name: string
  fontScale: number
  collapsed: boolean
  motion: boolean
}
