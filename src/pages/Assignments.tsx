import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Lightbulb } from 'lucide-react'
import { Card, KindTag, Note, Page, Seg, SlideImg, Src, Star2, bidi } from '../components/ui'
import { ASSIGNMENTS } from '../data/assignments'
import type { Assignment } from '../data/types'
import { setState, useStore } from '../lib/store'

export default function Assignments() {
  const [p, set] = useSearchParams(),
    st = useStore(s => s.assign),
    a = ASSIGNMENTS.find(x => x.id === p.get('a')) ?? ASSIGNMENTS[0],
    done = ASSIGNMENTS.filter(x => st[x.id]?.shown).length
  return (
    <Page title="التكليفات" sub="أسئلة وردت في الشرائح دون إجابة. حاول أولًا، ثم قارن بالحل.">
      <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="max-lg:order-2">
          <p className="mb-2 text-sm text-muted">
            حللت {done} من {ASSIGNMENTS.length}
          </p>
          <ol className="card divide-y divide-line">
            {ASSIGNMENTS.map((x, i) => (
              <li key={x.id}>
                <button
                  aria-current={x.id === a.id ? 'true' : undefined}
                  onClick={() => {
                    set({ a: x.id }, { replace: true })
                    if (innerWidth < 1024) scrollTo(0, 0)
                  }}
                  className={`flex w-full items-start gap-2 px-4 py-2.5 text-start text-[.92rem] hover:bg-card2 ${x.id === a.id ? 'bg-blue/15 font-bold' : ''}`}
                >
                  <span className="text-muted">{i + 1}.</span>
                  <span className="flex-1">{bidi(x.ar)}</span>
                  {st[x.id]?.shown && <CheckCircle2 size={17} className="mt-1 shrink-0 text-okt" aria-label="محلول" />}
                </button>
              </li>
            ))}
          </ol>
        </div>
        <One key={a.id} a={a} />
      </div>
    </Page>
  )
}
function One({ a }: { a: Assignment }) {
  const s = useStore(x => x.assign[a.id]),
    [hint, setHint] = useState(false),
    up = (p: Partial<{ answer: string; shown: boolean; self: 'yes' | 'partly' | 'no' }>) =>
      setState(x => ({
        assign: { ...x.assign, [a.id]: { ...(x.assign[a.id] ?? { answer: '', shown: false }), ...p, t: Date.now() } },
      })),
    txt = s?.answer ?? ''
  return (
    <Card className="space-y-4 self-start !p-6">
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <KindTag k="lecture" />
          <h2 dir="ltr" className="font-en mt-2 text-left text-xl">
            {a.q}
          </h2>
          <p className="mt-1 text-muted">{bidi(a.ar)}</p>
        </div>
        <Star2 m={{ ref: `asg:${a.id}`, title: a.q, to: `/assignments?a=${a.id}`, kind: 'تكليف' }} />
      </div>
      <Src s={a.src} />
      <details>
        <summary className="font-semibold">اعرض الشريحة</summary>
        <div className="mt-3 max-w-2xl">
          <SlideImg c={a.src.course} n={a.src.slides[0]} />
        </div>
      </details>
      <label className="block">
        <span className="mb-1 block font-bold">محاولتك</span>
        <textarea
          className="inp min-h-28"
          dir="auto"
          value={txt}
          disabled={s?.shown}
          onChange={e => up({ answer: e.target.value })}
          placeholder="اكتب إجابتك قبل رؤية الحل"
        />
      </label>
      {hint && (
        <Note>
          <Lightbulb size={16} className="inline" /> {bidi(a.hint)}
        </Note>
      )}
      {!s?.shown ? (
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-p" disabled={txt.trim().length < 2} onClick={() => up({ shown: true })}>
            قارن بالحل
          </button>
          {!hint && (
            <button className="btn" onClick={() => setHint(true)}>
              <Lightbulb size={17} />
              تلميح
            </button>
          )}
          {txt.trim().length < 2 && <span className="self-center text-sm text-muted">يفتح الحل بعد كتابة محاولة.</span>}
        </div>
      ) : (
        <div className="space-y-4 border-t border-line pt-4">
          <div>
            <KindTag k="assignment" />{' '}
            <span className="text-sm text-muted">حل من إعداد المنصة، لم يرد في الشرائح.</span>
            <p dir="ltr" className="font-en mt-2 rounded-xl bg-ok/10 p-4 text-left font-medium">
              {a.answer}
            </p>
            <ul className="mt-3 list-disc space-y-1 ps-5">
              {a.detail.map(d => (
                <li key={d}>{bidi(d)}</li>
              ))}
            </ul>
          </div>
          <Note>
            <KindTag k="extra" /> {bidi(a.extra)}
          </Note>
          <div>
            <p className="mb-2 font-bold">كيف كانت محاولتك؟</p>
            <Seg
              label="تقييمك"
              value={s.self ?? ('' as 'yes')}
              onChange={v => up({ self: v })}
              items={[
                { id: 'yes', label: 'صحيحة' },
                { id: 'partly', label: 'ناقصة' },
                { id: 'no', label: 'خاطئة' },
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link className="font-bold text-bluet hover:underline" to={`/lesson/${a.lesson}`}>
              راجع الدرس
            </Link>
            <button className="btn btn-g" onClick={() => up({ shown: false, self: undefined })}>
              أخفِ الحل وأعد المحاولة
            </button>
          </div>
        </div>
      )}
    </Card>
  )
}
