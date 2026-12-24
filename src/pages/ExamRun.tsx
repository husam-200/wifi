import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Flag, Timer } from 'lucide-react'
import { Card, Empty, Modal, Note, Page } from '../components/ui'
import { AnswerInput, QHead, STATUS, Solution } from '../components/Question'
import { isEssay, questionById } from '../data/questions'
import type { ActiveExam } from '../data/types'
import { grade } from '../lib/exam'
import { remaining, submitExam } from '../lib/session'
import { setState, useStore } from '../lib/store'

const mm = (ms: number) => {
  const s = Math.ceil(ms / 1000),
    p = (n: number) => String(n).padStart(2, '0')
  return `${p(Math.floor(s / 60))}:${p(s % 60)}`
}
const upd = (p: Partial<ActiveExam>) => setState(s => (s.active ? { active: { ...s.active, ...p } } : {}))
export default function ExamRun() {
  const a = useStore(s => s.active),
    nav = useNavigate(),
    [, tick] = useState(0),
    [ask, setAsk] = useState(false)
  const finish = () => {
    const id = submitExam()
    if (id) nav(`/exams/result/${id}`, { replace: true })
  }
  useEffect(() => {
    if (!a?.config.minutes) return
    const f = () => {
      if (remaining(a) <= 0) finish()
      else tick(x => x + 1)
    }
    f()
    const t = setInterval(f, 1000)
    return () => clearInterval(t)
  }, [a?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!a)
    return (
      <Page title="لا يوجد اختبار جارٍ">
        <Empty
          title="لم تبدأ اختبارًا"
          action={
            <Link className="btn btn-p" to="/exams">
              اختر اختبارًا
            </Link>
          }
        />
      </Page>
    )
  const ids = a.questionIds.filter(i => questionById[i]),
    k = Math.min(a.current, ids.length - 1),
    q = questionById[ids[k]],
    v = a.answers[q.id],
    practice = a.config.mode === 'practice',
    shown = a.revealed.includes(q.id),
    done = (i: string) => grade(questionById[i], a.answers[i]).status !== 'blank',
    left = remaining(a),
    n = ids.filter(done).length,
    res = shown && !isEssay(q.type) ? grade(q, v) : null
  const go = (i: number) => {
      upd({ current: i })
      scrollTo(0, 0)
    },
    flag = a.flagged.includes(q.id)
  return (
    <Page
      title={a.config.title}
      actions={
        <>
          {Number.isFinite(left) && (
            <span role="timer" className={`btn font-mono ${left < 60000 ? '!border-err !text-errt' : ''}`}>
              <Timer size={17} />
              <bdi>{mm(left)}</bdi>
            </span>
          )}
          <button className="btn btn-p" onClick={() => setAsk(true)}>
            تسليم
          </button>
        </>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="space-y-4">
          <Card className="space-y-5 !p-6">
            <QHead key={q.id} q={q} n={k + 1} star={practice} />
            <AnswerInput
              key={`i${q.id}`}
              q={q}
              value={v}
              onChange={x => {
                if (a.config.minutes && remaining(a) <= 0) return finish()
                setState(s =>
                  s.active ? { active: { ...s.active, answers: { ...s.active.answers, [q.id]: x } } } : {},
                )
              }}
              locked={shown}
              show={shown}
            />
            {practice && !shown && (
              <button className="btn" disabled={!done(q.id)} onClick={() => upd({ revealed: [...a.revealed, q.id] })}>
                {isEssay(q.type) ? 'أظهر الإجابة النموذجية' : 'تحقق من الإجابة'}
              </button>
            )}
            {shown && (
              <div className="space-y-3">
                {res && (
                  <Note tone={res.status === 'correct' ? 'ok' : res.status === 'partial' ? 'warn' : 'err'}>
                    <b>{STATUS[res.status][0]}</b>
                  </Note>
                )}
                <Solution q={q} />
                {isEssay(q.type) && <p className="text-sm text-muted">تقيّم إجابتك بالمعايير بعد التسليم.</p>}
              </div>
            )}
          </Card>
          <div className="flex items-center justify-between gap-2">
            <button className="btn" disabled={!k} onClick={() => go(k - 1)}>
              <ChevronRight size={17} />
              السابق
            </button>
            <button
              className={`btn ${flag ? '!border-warn !text-warnt' : ''}`}
              aria-pressed={flag}
              onClick={() => upd({ flagged: flag ? a.flagged.filter(x => x !== q.id) : [...a.flagged, q.id] })}
            >
              <Flag size={17} />
              {flag ? 'معلَّم للمراجعة' : 'علّم للمراجعة'}
            </button>
            {k < ids.length - 1 ? (
              <button className="btn btn-p" onClick={() => go(k + 1)}>
                التالي
                <ChevronLeft size={17} />
              </button>
            ) : (
              <button className="btn btn-p" onClick={() => setAsk(true)}>
                إنهاء
              </button>
            )}
          </div>
        </div>
        <Card className="self-start lg:sticky lg:top-20">
          <p className="mb-3 font-bold">
            أجبت عن {n} من {ids.length}
          </p>
          <div className="grid grid-cols-6 gap-1.5 lg:grid-cols-5">
            {ids.map((i, j) => (
              <button
                key={i}
                aria-label={`السؤال ${j + 1}${done(i) ? '، أُجيب' : ''}${a.flagged.includes(i) ? '، معلَّم' : ''}`}
                aria-current={j === k ? 'step' : undefined}
                onClick={() => go(j)}
                className={`relative grid h-10 place-items-center rounded-lg border font-mono text-sm ${j === k ? 'border-cyan ring-2 ring-cyan/40' : 'border-line2'} ${done(i) ? 'bg-blue/25 font-bold' : ''}`}
              >
                {j + 1}
                {a.flagged.includes(i) && <span className="absolute -top-1 -start-1 size-3 rounded-full bg-warn" />}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted">
            الأزرق أُجيب، والنقطة البرتقالية معلَّم للمراجعة. الإجابات محفوظة تلقائيًا.
          </p>
        </Card>
      </div>
      {ask && (
        <Modal title="تسليم الاختبار" onClose={() => setAsk(false)}>
          <p>
            {n === ids.length ? 'أجبت عن كل الأسئلة.' : `لم تجب عن ${ids.length - n} من ${ids.length}.`}
            {a.flagged.length ? ` لديك ${a.flagged.length} معلَّمة للمراجعة.` : ''} لا يمكن تعديل الإجابات بعد التسليم.
          </p>
          <div className="mt-4 flex gap-2">
            <button className="btn btn-p" onClick={finish}>
              سلّم الآن
            </button>
            <button className="btn" onClick={() => setAsk(false)}>
              أكمل الحل
            </button>
          </div>
        </Modal>
      )}
    </Page>
  )
}
