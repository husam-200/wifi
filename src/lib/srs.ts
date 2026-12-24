import type { CardLevel } from '../data/types'
/** SM-2 style scheduling with the five levels used in the cards page. Intervals are in days. */
export interface Srs {
  level: CardLevel
  due: number
  ivl: number
  ease: number
  reps: number
  t: number
}
export const DAY = 86400000
export const LEVELS: { id: CardLevel; label: string }[] = [
  { id: 'again', label: 'لم أعرف' },
  { id: 'hard', label: 'صعب' },
  { id: 'medium', label: 'متوسط' },
  { id: 'easy', label: 'سهل' },
  { id: 'mastered', label: 'متقن' },
]
const EASE: Record<CardLevel, number> = { again: -0.3, hard: -0.15, medium: 0, easy: 0.1, mastered: 0.15 }
const FIRST: Record<CardLevel, number> = { again: 0, hard: 1, medium: 2, easy: 4, mastered: 10 }
const MULT: Record<CardLevel, number> = { again: 0, hard: 1.2, medium: 1, easy: 1.4, mastered: 2 }

export function schedule(prev: Srs | undefined, level: CardLevel, now = Date.now()): Srs {
  const ease = Math.max(1.3, (prev?.ease ?? 2.3) + EASE[level])
  if (level === 'again') return { level, ease, ivl: 0, reps: 0, due: now + 10 * 60000, t: now }
  const reps = (prev?.reps ?? 0) + 1
  const ivl =
    !prev || prev.ivl === 0
      ? FIRST[level]
      : Math.min(180, Math.max(FIRST[level], Math.round(prev.ivl * (level === 'hard' ? 1.2 : ease * MULT[level]))))
  return { level, ease, ivl, reps, due: now + ivl * DAY, t: now }
}
export const isDue = (s: Srs | undefined, now = Date.now()) => !s || s.due <= now
export const dueText = (s: Srs) =>
  s.ivl === 0
    ? 'بعد 10 دقائق'
    : s.ivl === 1
      ? 'غدًا'
      : s.ivl === 2
        ? 'بعد يومين'
        : `بعد ${s.ivl} ${s.ivl <= 10 ? 'أيام' : 'يومًا'}`
