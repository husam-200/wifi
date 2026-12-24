import { useSyncExternalStore } from 'react'
import type { ActiveExam, Bookmark, ExamAttempt, Note, Source, UserSettings } from '../data/types'
import type { Srs } from './srs'

export interface ChatMsg {
  role: 'user' | 'wifi'
  text: string
  t: number
  links?: { to: string; label: string }[]
  src?: Source[]
  q?: string
  cmp?: string
  dia?: string
  lesson?: string
}
export interface State {
  v: 1
  settings: UserSettings
  done: Record<string, number>
  opened: Record<string, number>
  pos: Record<string, number>
  last: { to: string; title: string; t: number } | null
  slides: Record<string, number>
  notes: Note[]
  marks: Bookmark[]
  srs: Record<string, Srs>
  attempts: ExamAttempt[]
  active: ActiveExam | null
  practice: Record<string, { ok: number; bad: number; t: number }>
  assign: Record<string, { answer: string; shown: boolean; self?: 'yes' | 'partly' | 'no'; t: number }>
  chat: ChatMsg[]
  time: Record<string, number>
  challenges: Record<string, number>
}
export const KEY = 'wifi-academy-v1'
export const initial = (): State => ({
  v: 1,
  settings: { theme: 'dark', name: '', fontScale: 1, collapsed: false, motion: true },
  done: {},
  opened: {},
  pos: {},
  last: null,
  slides: {},
  notes: [],
  marks: [],
  srs: {},
  attempts: [],
  active: null,
  practice: {},
  assign: {},
  chat: [],
  time: {},
  challenges: {},
})

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
/** Merge untrusted JSON into a valid state; wrong-typed sections fall back to empty. Throws if it is not our format. */
export function sanitize(x: unknown): State {
  if (!isObj(x) || x.v !== 1) throw new Error('الملف ليس نسخة احتياطية صالحة من WIFI Academy.')
  const base = initial() as unknown as Record<string, unknown>
  for (const k of Object.keys(base)) {
    const v = x[k],
      b = base[k]
    if (v === undefined || k === 'v') continue
    if (Array.isArray(b) ? Array.isArray(v) : isObj(b) ? isObj(v) : v === null || isObj(v))
      base[k] = isObj(b) && isObj(v) ? { ...b, ...v } : v
  }
  const s = base as unknown as State
  const clean = <T>(a: T[], ok: (i: T) => boolean) => a.filter(i => isObj(i) && ok(i))
  s.notes = clean(
    s.notes,
    n => typeof n.id === 'string' && typeof n.text === 'string' && typeof n.to === 'string' && n.to.startsWith('/'),
  )
  s.marks = clean(s.marks, m => typeof m.ref === 'string' && typeof m.to === 'string' && m.to.startsWith('/'))
  s.attempts = clean(s.attempts, a => Array.isArray(a.answers) && isObj(a.config))
  s.chat = clean(s.chat, m => typeof m.text === 'string')
  if (
    s.active &&
    (!Array.isArray(s.active.questionIds) ||
      !isObj(s.active.answers) ||
      !isObj(s.active.config) ||
      !Array.isArray(s.active.flagged) ||
      !Array.isArray(s.active.revealed))
  )
    s.active = null
  if (s.last && (typeof s.last.to !== 'string' || !s.last.to.startsWith('/'))) s.last = null
  if (s.settings.theme !== 'light') s.settings.theme = 'dark'
  s.settings.fontScale = Math.min(1.3, Math.max(0.9, Number(s.settings.fontScale) || 1))
  s.settings.name = String(s.settings.name ?? '').slice(0, 60)
  return s
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? sanitize(JSON.parse(raw)) : initial()
  } catch {
    return initial()
  }
}
let state: State = load()
export let storageError = ''
const subs = new Set<() => void>()
export const getState = () => state
export function setState(f: (s: State) => Partial<State>) {
  state = { ...state, ...f(state) }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    storageError = ''
  } catch {
    storageError = 'تعذر الحفظ في المتصفح. صدّر بياناتك من الإعدادات.'
  }
  subs.forEach(s => s())
}
const subscribe = (cb: () => void) => {
  subs.add(cb)
  return () => {
    subs.delete(cb)
  }
}
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state))
}
if (typeof window !== 'undefined')
  window.addEventListener('storage', e => {
    if (e.key === KEY) {
      state = load()
      subs.forEach(s => s())
    }
  })

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
export const dayKey = (t = Date.now()) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const toggleMark = (m: Omit<Bookmark, 't'>) =>
  setState(s => ({
    marks: s.marks.some(x => x.ref === m.ref)
      ? s.marks.filter(x => x.ref !== m.ref)
      : [{ ...m, t: Date.now() }, ...s.marks],
  }))
export const saveNote = (ref: string, title: string, to: string, text: string) =>
  setState(s => {
    const old = s.notes.find(n => n.ref === ref)
    if (!text.trim()) return { notes: s.notes.filter(n => n.ref !== ref) }
    return {
      notes: old
        ? s.notes.map(n => (n.ref === ref ? { ...n, text, t: Date.now() } : n))
        : [{ id: uid(), ref, title, to, text, t: Date.now() }, ...s.notes],
    }
  })
export const setSettings = (p: Partial<UserSettings>) => setState(s => ({ settings: { ...s.settings, ...p } }))
export const recordPractice = (qid: string, ok: boolean) =>
  setState(s => {
    const p = s.practice[qid] ?? { ok: 0, bad: 0, t: 0 }
    return { practice: { ...s.practice, [qid]: { ok: p.ok + (ok ? 1 : 0), bad: p.bad + (ok ? 0 : 1), t: Date.now() } } }
  })
