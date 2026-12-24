import type { Lesson } from '../types'
import { principles } from './principles'
import { concepts } from './concepts'
import { frames } from './frames'
import { COURSES } from '../courses'

const byId = new Map([...principles, ...concepts, ...frames].map(l => [l.id, l]))
/** Lessons in teaching order, as defined by the chapters in courses.ts. */
export const LESSONS: Lesson[] = COURSES.flatMap(c =>
  c.chapters.flatMap(ch =>
    ch.lessons.map(id => {
      const l = byId.get(id)
      if (!l) throw new Error(`Missing lesson: ${id}`)
      return l
    }),
  ),
)
export const lessonById = Object.fromEntries(LESSONS.map(l => [l.id, l])) as Record<string, Lesson>
