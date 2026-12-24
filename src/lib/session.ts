import type { ActiveExam, ExamConfig } from '../data/types'
import { questionById } from '../data/questions'
import { buildExam, grade } from './exam'
import { getState, setState, uid } from './store'

export const baseConfig = (
  p: Partial<ExamConfig> & { kind: string; title: string; count: number; minutes: number },
): ExamConfig => ({ courses: [], topics: [], types: [], difficulties: [], mode: 'exam', ...p })
export function startExam(config: ExamConfig, ids?: string[]): boolean {
  const seed = Math.floor(Math.random() * 2 ** 31),
    questionIds = ids ?? buildExam(config, seed)
  if (!questionIds.length) return false
  setState(() => ({
    active: {
      id: uid(),
      config: { ...config, count: questionIds.length },
      questionIds,
      answers: {},
      flagged: [],
      revealed: [],
      current: 0,
      startedAt: Date.now(),
      seed,
    },
  }))
  return true
}
export const remaining = (a: ActiveExam, now = Date.now()) =>
  a.config.minutes ? Math.max(0, a.startedAt + a.config.minutes * 60000 - now) : Infinity
/** Grades the running exam, stores the attempt and returns its id. */
export function submitExam(): string | null {
  const a = getState().active
  if (!a) return null
  const end = a.config.minutes ? Math.min(Date.now(), a.startedAt + a.config.minutes * 60000) : Date.now()
  const answers = a.questionIds.filter(id => questionById[id]).map(id => grade(questionById[id], a.answers[id]))
  setState(s => ({
    active: null,
    attempts: [
      ...s.attempts,
      { id: a.id, config: a.config, startedAt: a.startedAt, finishedAt: end, answers, seed: a.seed },
    ],
  }))
  return a.id
}
export function gradeEssay(attemptId: string, qid: string, rubric: boolean[]) {
  setState(s => ({
    attempts: s.attempts.map(t =>
      t.id !== attemptId
        ? t
        : { ...t, answers: t.answers.map(x => (x.qid === qid ? grade(questionById[qid], x.value, rubric) : x)) },
    ),
  }))
}
