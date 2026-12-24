import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Card, Empty, Page } from '../components/ui'
import { Practice } from '../components/Question'
import { DIFF_LABEL, QUESTIONS, TOPICS, TYPE_LABEL, lessonOfQuestion, questionById } from '../data/questions'
import { COURSES } from '../data/courses'
import { lessonById } from '../data/lessons'
import { weakQuestions } from '../lib/exam'
import { norm, tokens } from '../lib/search'
import { getState } from '../lib/store'

const PER = 8
export default function Bank() {
  const [p, set] = useSearchParams(),
    g = (k: string) => p.get(k) ?? '',
    [page, setPage] = useState(0)
  const upd = (o: Record<string, string>) => {
    const n = new URLSearchParams(p)
    n.delete('q')
    for (const [k, v] of Object.entries(o))
      if (v) n.set(k, v)
      else n.delete(k)
    setPage(0)
    set(n, { replace: true })
  }
  const one = questionById[g('q')],
    key = p.toString()
  // Status filters are taken from a snapshot so a card does not vanish the moment it is answered.
  const list = useMemo(() => {
    const s = getState(),
      wrong = new Set(weakQuestions(s.attempts, s.practice)),
      fav = new Set(s.marks.map(m => m.ref)),
      tk = tokens(g('w'))
    const seen = new Set([
      ...Object.keys(s.practice),
      ...s.attempts.flatMap(a => a.answers.filter(x => x.status !== 'blank').map(x => x.qid)),
    ])
    return QUESTIONS.filter(
      q =>
        (!g('c') || q.course === g('c')) &&
        (!g('topic') || q.topic === g('topic')) &&
        (!g('type') || q.type === g('type')) &&
        (!g('d') || q.difficulty === g('d')) &&
        (!g('l') || lessonOfQuestion[q.id] === g('l')) &&
        (g('s') !== 'wrong' || wrong.has(q.id)) &&
        (g('s') !== 'new' || !seen.has(q.id)) &&
        (g('s') !== 'fav' || fav.has(`q:${q.id}`)) &&
        tk.every(t => norm(`${q.q} ${q.ar ?? ''}`).includes(t)),
    )
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const pages = Math.ceil(list.length / PER),
    sel = (k: string, label: string, o: [string, string][]) => (
      <select
        aria-label={label}
        className="inp"
        value={g(k)}
        onChange={e => upd({ [k]: e.target.value, ...(k === 'c' ? { topic: '' } : {}) })}
      >
        <option value="">{label}</option>
        {o.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    )
  return (
    <Page
      title="بنك الأسئلة"
      sub={`${QUESTIONS.length} سؤالًا تدريبيًا أُعدت من المحاضرات بـ 14 نوعًا. ليست أسئلة اختبار الدكتور.`}
    >
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <input
          className="inp"
          aria-label="البحث في الأسئلة"
          placeholder="ابحث في نص السؤال"
          value={g('w')}
          onChange={e => upd({ w: e.target.value })}
        />
        {sel(
          'c',
          'كل المحاضرات',
          COURSES.map(c => [c.id, c.titleEn]),
        )}
        {sel(
          'topic',
          'كل الموضوعات',
          TOPICS.filter(t => !g('c') || t.course === g('c')).map(t => [t.topic, t.topic]),
        )}
        {sel('type', 'كل الأنواع', Object.entries(TYPE_LABEL))}
        {sel('d', 'كل المستويات', Object.entries(DIFF_LABEL))}
        {sel('s', 'كل الحالات', [
          ['new', 'لم أجب عنها'],
          ['wrong', 'أخطأت فيها'],
          ['fav', 'المفضلة'],
        ])}
      </div>
      {one ? (
        <>
          <Card className="!p-6">
            <Practice key={one.id} q={one} />
          </Card>
          <button className="btn mt-4" onClick={() => set({}, { replace: true })}>
            كل الأسئلة
          </button>
        </>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-3 text-muted">
            <span role="status">
              {list.length} سؤالًا{g('l') && lessonById[g('l')] ? ` من درس «${lessonById[g('l')].titleAr}»` : ''}
            </span>
            {key && (
              <button
                className="btn btn-g"
                onClick={() => {
                  setPage(0)
                  set({}, { replace: true })
                }}
              >
                مسح التصفية
              </button>
            )}
          </div>
          {!list.length ? (
            <Empty title={g('s') === 'wrong' ? 'لا توجد أسئلة أخطأت فيها' : 'لا توجد أسئلة مطابقة'}>
              غيّر التصفية أو امسحها.
            </Empty>
          ) : (
            <div className="space-y-4">
              {list.slice(page * PER, page * PER + PER).map((q, i) => (
                <Card key={q.id} className="!p-5">
                  <Practice q={q} n={page * PER + i + 1} />
                </Card>
              ))}
            </div>
          )}
          {pages > 1 && (
            <nav aria-label="الصفحات" className="mt-5 flex items-center justify-center gap-3">
              <button
                className="btn"
                disabled={!page}
                onClick={() => {
                  setPage(page - 1)
                  scrollTo(0, 0)
                }}
              >
                السابقة
              </button>
              <span>
                <bdi>
                  {page + 1} / {pages}
                </bdi>
              </span>
              <button
                className="btn"
                disabled={page >= pages - 1}
                onClick={() => {
                  setPage(page + 1)
                  scrollTo(0, 0)
                }}
              >
                التالية
              </button>
            </nav>
          )}
        </>
      )}
    </Page>
  )
}
