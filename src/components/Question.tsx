import { useId, useMemo, useState } from 'react'
import { Check, X } from 'lucide-react'
import type { AnswerValue, Question, StudentAnswer } from '../data/types'
import { DIFF_LABEL, TYPE_LABEL, isEssay } from '../data/questions'
import { grade, matchOrder } from '../lib/exam'
import { recordPractice } from '../lib/store'
import { KindTag, Note, Rich, SlideImg, Src, Star2, bidi } from './ui'

export const isLatin = (s: string) => !/[\u0600-\u06ff]/.test(s)
export function QHead({ q, n, star = true }: { q: Question; n?: number; star?: boolean }) {
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <span className="tag !bg-blue/15 !text-bluet">{TYPE_LABEL[q.type]}</span>
        <span className="tag">{DIFF_LABEL[q.difficulty]}</span>
        <span className="tag">{q.topic}</span>
        <span className="tag">
          <bdi>{q.points}</bdi> درجة
        </span>
        {star && (
          <span className="ms-auto">
            <Star2 m={{ ref: `q:${q.id}`, title: q.q, to: `/bank?q=${q.id}`, kind: 'سؤال' }} />
          </span>
        )}
      </div>
      <div className="font-semibold text-[1.05rem]" dir={isLatin(q.q) ? 'ltr' : undefined}>
        {n !== undefined && <span className="text-muted">{n}. </span>}
        <Rich>{q.q}</Rich>
      </div>
      {q.ar && <p className="mt-1 text-muted">{bidi(q.ar)}</p>}
      {q.slideImage && (
        <div className="mt-3 max-w-3xl">
          <SlideImg c={q.src.course} n={q.src.slides[0]} />
        </div>
      )}
    </div>
  )
}
export function AnswerInput({
  q,
  value,
  onChange,
  locked,
  show,
}: {
  q: Question
  value: AnswerValue | undefined
  onChange: (v: AnswerValue) => void
  locked?: boolean
  show?: boolean
}) {
  const id = useId(),
    order = useMemo(() => (q.pairs ? matchOrder(q) : []), [q])
  if (q.options)
    return (
      <div role="radiogroup" aria-label="الخيارات" className="space-y-2">
        {q.options.map((o, i) => {
          const on = value === i,
            right = show && i === q.answer,
            wrong = show && on && !right
          return (
            <label
              key={i}
              dir={isLatin(o) ? 'ltr' : undefined}
              className={`flex min-h-12 items-center gap-3 rounded-xl border px-4 py-2 ${right ? 'border-ok bg-ok/10' : wrong ? 'border-err bg-err/10' : on ? 'border-blue bg-blue/10' : 'border-line hover:border-line2'} ${locked ? '' : 'cursor-pointer'}`}
            >
              <input type="radio" name={id} checked={on} disabled={locked} onChange={() => onChange(i)} />
              <span className="flex-1">
                <Rich>{o}</Rich>
              </span>
              {right && <Check size={18} className="text-okt" aria-label="الإجابة الصحيحة" />}
              {wrong && <X size={18} className="text-errt" aria-label="اختيارك" />}
            </label>
          )
        })}
      </div>
    )
  if (q.pairs) {
    const v = Array.isArray(value) ? value : q.pairs.map(() => -1)
    return (
      <div className="space-y-2">
        {q.pairs.map(([l], i) => {
          const ok = v[i] === i
          return (
            <div key={i} className="grid items-center gap-2 sm:grid-cols-[minmax(120px,1fr)_2fr]">
              <label htmlFor={`${id}${i}`} className="font-semibold">
                {bidi(l)}
              </label>
              <select
                id={`${id}${i}`}
                disabled={locked}
                className={`inp ${show ? (ok ? '!border-ok' : '!border-err') : ''}`}
                value={v[i]}
                onChange={e => onChange(v.map((x, k) => (k === i ? Number(e.target.value) : x)))}
              >
                <option value={-1}>اختر المقابل</option>
                {order.map(k => (
                  <option key={k} value={k}>
                    {q.pairs![k][1]}
                  </option>
                ))}
              </select>
            </div>
          )
        })}
      </div>
    )
  }
  if (isEssay(q.type))
    return (
      <textarea
        aria-label="إجابتك"
        className="inp min-h-36"
        dir="auto"
        disabled={locked}
        value={String(value ?? '')}
        onChange={e => onChange(e.target.value)}
        placeholder="اكتب إجابتك كما ستكتبها في الاختبار"
      />
    )
  return (
    <div className="flex max-w-md items-center gap-2" dir="ltr">
      <input
        aria-label="إجابتك"
        className="inp"
        dir="auto"
        disabled={locked}
        inputMode={q.type === 'calc' ? 'decimal' : undefined}
        value={String(value ?? '')}
        onChange={e => onChange(e.target.value)}
        placeholder={q.type === 'calc' ? 'Number' : ''}
      />
      {q.unit && <span className="shrink-0 font-mono text-muted">{q.unit}</span>}
    </div>
  )
}
export const correctText = (q: Question) =>
  q.options
    ? q.options[q.answer!]
    : q.pairs
      ? q.pairs.map(p => p.join(' = ')).join('\n')
      : q.type === 'calc'
        ? `${q.value} ${q.unit ?? ''}`
        : q.accept
          ? q.accept[0]
          : (q.model ?? '')
export function Solution({ q }: { q: Question }) {
  const a = correctText(q)
  return (
    <div className="space-y-3 rounded-xl bg-bg2 p-4">
      <div>
        <p className="text-sm font-bold text-okt">الإجابة النموذجية</p>
        <p className="whitespace-pre-line" dir={isLatin(a) ? 'ltr' : undefined}>
          <Rich>{a}</Rich>
        </p>
      </div>
      <div>
        <p className="text-sm font-bold">{isEssay(q.type) ? 'توضيح' : 'السبب'}</p>
        <p>
          <Rich>{q.explain}</Rich>
        </p>
      </div>
      <Src s={q.src} />
    </div>
  )
}
export function Rubric({ q, value, onChange }: { q: Question; value?: boolean[]; onChange: (v: boolean[]) => void }) {
  const v = value ?? q.rubric!.map(() => false)
  return (
    <fieldset className="rounded-xl border border-line p-4">
      <legend className="px-2 text-sm font-bold">قيّم إجابتك بالمعايير</legend>
      <p className="mb-2 text-sm text-muted">لا تُصحح الإجابة المقالية آليًا. قارنها بالنموذج وعلّم ما حققته منها.</p>
      {q.rubric!.map((r, i) => (
        <label key={i} className="flex min-h-9 items-center gap-3">
          <input
            type="checkbox"
            checked={v[i]}
            onChange={e => onChange(v.map((x, k) => (k === i ? e.target.checked : x)))}
          />
          {bidi(r)}
        </label>
      ))}
      {!value && (
        <button className="btn mt-2" onClick={() => onChange(v)}>
          لم أحقق أيًا منها
        </button>
      )}
    </fieldset>
  )
}
export const STATUS: Record<StudentAnswer['status'], [string, string]> = {
  correct: ['صحيح', 'text-okt'],
  partial: ['صحيح جزئيًا', 'text-warnt'],
  wrong: ['خطأ', 'text-errt'],
  blank: ['لم يُجب', 'text-muted'],
  pending: ['بانتظار تقييمك', 'text-warnt'],
}

/** Self-contained practice item: answer, check, explanation, and progress recording. */
export function Practice({ q, n }: { q: Question; n?: number }) {
  const [v, setV] = useState<AnswerValue>(null),
    [res, setRes] = useState<StudentAnswer | null>(null),
    [rub, setRub] = useState<boolean[]>(),
    essay = isEssay(q.type)
  const blank = grade(q, v).status === 'blank'
  const check = () => {
    const r = grade(q, v)
    setRes(r)
    if (!essay) recordPractice(q.id, r.status === 'correct')
  }
  const rate = (r: boolean[]) => {
    const g = grade(q, v, r)
    if (!rub) recordPractice(q.id, g.score >= g.max * 0.5)
    setRub(r)
    setRes(g)
  }
  return (
    <div className="space-y-4">
      <QHead q={q} n={n} />
      <AnswerInput q={q} value={v} onChange={setV} locked={!!res} show={!!res} />
      {!res ? (
        <button className="btn btn-p" disabled={blank} onClick={check}>
          {essay ? 'أظهر الإجابة النموذجية' : 'تحقق'}
        </button>
      ) : (
        <div className="space-y-3" aria-live="polite">
          {(!essay || rub) && (
            <Note tone={res.status === 'correct' ? 'ok' : res.status === 'partial' ? 'warn' : 'err'}>
              <b>{STATUS[res.status][0]}</b>، الدرجة{' '}
              <bdi>
                {res.score} / {res.max}
              </bdi>
            </Note>
          )}
          <Solution q={q} />
          {essay && <Rubric q={q} value={rub} onChange={rate} />}
          <button
            className="btn"
            onClick={() => {
              setRes(null)
              setV(null)
              setRub(undefined)
            }}
          >
            حاول مرة أخرى
          </button>
        </div>
      )}
    </div>
  )
}
export { KindTag }
