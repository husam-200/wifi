import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2, FlaskConical } from 'lucide-react'
import { CopyBtn, Empty, KindTag, Note, Page, Rich, Src, Star2, Table, Tex, bidi, slideUrl } from '../components/ui'
import Diagram from '../components/Diagram'
import { Practice } from '../components/Question'
import { LESSONS, lessonById } from '../data/lessons'
import { courseById } from '../data/courses'
import { formulaById } from '../data/formulas'
import { termById } from '../data/glossary'
import { COMPARISONS } from '../data/comparisons'
import { ASSIGNMENTS } from '../data/assignments'
import { QUESTIONS, isEssay, lessonOfQuestion } from '../data/questions'
import type { ContentKind, Lesson as L } from '../data/types'
import { getState, saveNote, setState, useStore } from '../lib/store'

const Sec = ({ id, t, k, children }: { id: string; t: string; k?: ContentKind; children: ReactNode }) => (
  <section id={id} data-sec className="scroll-mt-20 border-b border-line pb-7 last:border-0">
    <div className="mb-3 flex flex-wrap items-center gap-3">
      <h2 className="text-xl">{t}</h2>
      {k && <KindTag k={k} />}
    </div>
    <div className="space-y-3 max-w-[72ch]">{children}</div>
  </section>
)
const List = ({ items, ord }: { items: string[]; ord?: boolean }) => {
  const C = ord ? 'ol' : 'ul'
  return (
    <C className={`space-y-1.5 ps-6 marker:text-muted ${ord ? 'list-decimal' : 'list-disc'}`}>
      {items.map((x, i) => (
        <li key={i}>
          <Rich>{x}</Rich>
        </li>
      ))}
    </C>
  )
}
const plain = (l: L) =>
  `${l.titleAr} (${l.titleEn})\n\n${l.definitions.map(d => `${d.en}\n${d.ar}`).join('\n\n')}\n\n${l.simple}\n\nنقاط الاختبار:\n${l.examPoints.map(x => '- ' + x).join('\n')}\n\nالخلاصة: ${l.summary}`.replace(
    /[*$]/g,
    '',
  )

export default function Lesson() {
  const { id = '' } = useParams(),
    l = lessonById[id]
  return l ? (
    <View key={id} l={l} />
  ) : (
    <Page title="الدرس غير موجود">
      <Empty
        title="لا يوجد درس بهذا الرابط"
        action={
          <Link className="btn btn-p" to="/path">
            مسار التعلم
          </Link>
        }
      />
    </Page>
  )
}
function View({ l }: { l: L }) {
  const to = `/lesson/${l.id}`,
    done = useStore(s => !!s.done[l.id]),
    allDone = useStore(s => s.done),
    note = useStore(s => s.notes.find(n => n.ref === `lesson:${l.id}`)?.text ?? '')
  const [txt, setTxt] = useState(note),
    [cur, setCur] = useState('def'),
    i = LESSONS.indexOf(l),
    prev = LESSONS[i - 1],
    next = LESSONS[i + 1],
    c = courseById[l.course],
    ch = c.chapters.find(x => x.lessons.includes(l.id))!,
    body = useRef<HTMLDivElement>(null)
  const qs = useMemo(() => {
      const p = QUESTIONS.filter(q => lessonOfQuestion[q.id] === l.id && !isEssay(q.type))
      return p.slice(0, 3)
    }, [l]),
    all = QUESTIONS.filter(q => lessonOfQuestion[q.id] === l.id).length
  const cmp = COMPARISONS.filter(x => x.lesson === l.id),
    asg = ASSIGNMENTS.filter(x => x.lesson === l.id)
  const secs = (
    [
      ['def', 'التعريف الأصلي'],
      ['simple', 'الشرح المبسط'],
      ['acad', 'الشرح الأكاديمي'],
      ['why', 'لماذا يهم؟'],
      ['how', 'آلية العمل'],
      ['ex', 'الأمثلة'],
      l.formulas?.length && ['form', 'القوانين'],
      l.diagram && ['dia', 'الرسم'],
      (l.table || cmp.length) && ['cmp', 'المقارنة'],
      ['mis', 'أخطاء شائعة'],
      ['exam', 'نقاط الاختبار'],
      ['model', 'إجابة نموذجية'],
      (l.extra?.length || l.warnings?.length) && ['notes', 'إضافات وملاحظات'],
      asg.length && ['asg', 'تكليف مرتبط'],
      ['sum', 'الخلاصة'],
      ['quiz', 'تحقق من فهمك'],
      ['src', 'المصدر'],
    ] as (0 | undefined | false | [string, string])[]
  ).filter(Boolean) as [string, string][]

  useEffect(() => {
    setState(s => ({
      opened: { ...s.opened, [l.id]: s.opened[l.id] ?? Date.now() },
      last: { to, title: l.titleAr, t: Date.now() },
    }))
    const y = getState().pos[l.id] ?? 0
    requestAnimationFrame(() => window.scrollTo(0, y * document.documentElement.scrollHeight))
    let t: ReturnType<typeof setTimeout> | undefined
    const save = () => {
      const v = window.scrollY / document.documentElement.scrollHeight
      setState(s => ({ pos: { ...s.pos, [l.id]: v } }))
    }
    const f = () => {
      const e = [...document.querySelectorAll<HTMLElement>('[data-sec]')]
        .filter(x => x.getBoundingClientRect().top < 160)
        .at(-1)
      if (e) setCur(e.id)
      clearTimeout(t)
      t = setTimeout(save, 400)
    }
    window.addEventListener('scroll', f, { passive: true })
    return () => {
      window.removeEventListener('scroll', f)
      clearTimeout(t)
    }
  }, [l, to])
  useEffect(() => {
    if (txt === note) return
    const t = setTimeout(() => saveNote(`lesson:${l.id}`, l.titleAr, to, txt), 500)
    return () => clearTimeout(t)
  }, [txt, note, l, to])
  const toggle = () =>
    setState(s => {
      const d = { ...s.done }
      if (d[l.id]) delete d[l.id]
      else d[l.id] = Date.now()
      return { done: d }
    })
  const jump = (s: string) =>
    document.getElementById(s)?.scrollIntoView({ behavior: getState().settings.motion ? 'smooth' : 'auto' })
  const noteBox = (
    <label className="block">
      <span className="mb-1 block font-bold">ملاحظاتي</span>
      <textarea
        className="inp min-h-32"
        value={txt}
        onChange={e => setTxt(e.target.value)}
        onBlur={() => {
          if (txt !== note) saveNote(`lesson:${l.id}`, l.titleAr, to, txt)
        }}
        placeholder="تُحفظ تلقائيًا"
      />
    </label>
  )
  return (
    <Page
      title={l.titleAr}
      actions={
        <>
          <Star2 m={{ ref: `lesson:${l.id}`, title: l.titleAr, to, kind: 'درس' }} />
          <CopyBtn text={plain(l)} label="نسخ الملخص" />
          <button className={`btn ${done ? 'btn-on' : 'btn-p'}`} aria-pressed={done} onClick={toggle}>
            <CheckCircle2 size={18} />
            {done ? 'مكتمل' : 'أكملت الدرس'}
          </button>
        </>
      }
    >
      <div className="-mt-4 mb-6 flex flex-wrap items-center gap-3">
        <bdi className="font-en text-lg text-muted">{l.titleEn}</bdi>
        <Src s={l.src} />
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_240px] xl:grid-cols-[210px_minmax(0,1fr)_250px]">
        <nav aria-label="دروس الوحدة" className="max-xl:hidden">
          <div className="sticky top-24">
            <p className="mb-2 font-bold">{ch.title}</p>
            <ol className="space-y-0.5 border-s border-line">
              {ch.lessons.map(x => (
                <li key={x}>
                  <Link
                    to={`/lesson/${x}`}
                    aria-current={x === l.id ? 'page' : undefined}
                    className={`-ms-px flex items-center gap-2 border-s-2 py-1.5 ps-3 text-[.92rem] ${x === l.id ? 'border-blue font-bold text-bluet' : 'border-transparent text-muted hover:text-text'}`}
                  >
                    <span className="flex-1">{bidi(lessonById[x].titleAr)}</span>
                    {allDone[x] && <CheckCircle2 size={15} className="text-okt" aria-label="مكتمل" />}
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </nav>
        <div ref={body} className="min-w-0 space-y-7">
          <Sec id="def" t="التعريف الأصلي والترجمة" k="lecture">
            {l.definitions.map((d, k) => (
              <div key={k} className="rounded-xl bg-blue/8 p-4">
                <p dir="ltr" lang="en" className="font-en text-left font-medium">
                  {d.en}
                </p>
                <p className="mt-2 text-muted">{bidi(d.ar)}</p>
                {d.src && (
                  <div className="mt-2">
                    <Src s={d.src} />
                  </div>
                )}
              </div>
            ))}
          </Sec>
          <Sec id="simple" t="الشرح المبسط" k="simple">
            <p className="text-[1.06rem]">
              <Rich>{l.simple}</Rich>
            </p>
          </Sec>
          <Sec id="acad" t="الشرح الأكاديمي" k="simple">
            <List items={l.academic} />
          </Sec>
          <Sec id="why" t="لماذا يهم؟">
            <p>
              <Rich>{l.importance}</Rich>
            </p>
          </Sec>
          <Sec id="how" t="آلية العمل">
            <List ord items={l.how} />
            {l.sim && (
              <Link className="btn" to={l.sim.to}>
                <FlaskConical size={17} />
                {bidi(l.sim.label)}
              </Link>
            )}
          </Sec>
          <Sec id="ex" t="الأمثلة" k="example">
            <p>
              <b>من الحياة: </b>
              <Rich>{l.daily}</Rich>
            </p>
            <p>
              <b>تقني: </b>
              <Rich>{l.technical}</Rich>
            </p>
          </Sec>
          {l.formulas?.length ? (
            <Sec id="form" t="القوانين" k="lecture">
              {l.formulas.map(f => {
                const x = formulaById[f]
                return (
                  <div key={f} className="rounded-xl border border-line p-4">
                    <p className="font-bold">{x.name}</p>
                    {x.tex.map(t => (
                      <Tex block key={t}>
                        {t}
                      </Tex>
                    ))}
                    <p className="text-sm text-muted">
                      {x.symbols
                        .map(s => `${s[0]}: ${s[1]} (${s[2]})`)
                        .map((s, k) => (
                          <span key={k}>
                            {k > 0 && '، '}
                            {bidi(s)}
                          </span>
                        ))}
                    </p>
                    <p className="mt-2">
                      <b>مثال: </b>
                      {bidi(x.example.problem)}
                    </p>
                    <ol className="ps-5 font-mono text-sm" dir="ltr" style={{ textAlign: 'left' }}>
                      {x.example.solution.map(s => (
                        <li key={s}>{s}</li>
                      ))}
                    </ol>
                    <Link className="mt-2 inline-block font-bold text-bluet hover:underline" to={`/formulas?f=${f}`}>
                      افتح الحاسبة
                    </Link>
                  </div>
                )
              })}
            </Sec>
          ) : null}
          {l.diagram && (
            <Sec id="dia" t="الرسم" k="simple">
              <Diagram id={l.diagram} />
            </Sec>
          )}
          {(l.table || cmp.length > 0) && (
            <Sec id="cmp" t="المقارنة" k={l.table?.kind}>
              {l.table && <Table t={l.table} />}
              {cmp.map(x => (
                <Link
                  key={x.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 font-semibold hover:border-blue"
                  to={`/compare?c=${x.id}`}
                >
                  <bdi>{x.title}</bdi>
                  <ArrowLeft size={17} className="text-muted" />
                </Link>
              ))}
            </Sec>
          )}
          <Sec id="mis" t="أخطاء شائعة">
            <List items={l.mistakes} />
          </Sec>
          <Sec id="exam" t="نقاط الاختبار">
            <List items={l.examPoints} />
          </Sec>
          <Sec id="model" t="سؤال وإجابة نموذجية" k="simple">
            <div className="rounded-xl border border-line p-4">
              <p dir="ltr" className="font-en text-left font-bold">
                {l.model.q}
              </p>
              <p dir="ltr" className="font-en mt-2 text-left">
                {l.model.a}
              </p>
              <div className="mt-2">
                <CopyBtn text={`${l.model.q}\n${l.model.a}`} label="نسخ الإجابة" />
              </div>
            </div>
          </Sec>
          {l.extra?.length || l.warnings?.length ? (
            <Sec id="notes" t="إضافات وملاحظات">
              {l.warnings?.map(w => (
                <Note key={w} tone="err">
                  <div className="mb-1">
                    <KindTag k="warning" />
                  </div>
                  <Rich>{w}</Rich>
                </Note>
              ))}
              {l.extra?.map(w => (
                <Note key={w}>
                  <div className="mb-1">
                    <KindTag k="extra" />
                  </div>
                  <Rich>{w}</Rich>
                </Note>
              ))}
            </Sec>
          ) : null}
          {asg.length > 0 && (
            <Sec id="asg" t="تكليف مرتبط" k="lecture">
              {asg.map(a => (
                <Link
                  key={a.id}
                  to={`/assignments?a=${a.id}`}
                  className="block rounded-xl border border-line px-4 py-3 hover:border-blue"
                >
                  <bdi className="font-semibold">{a.q}</bdi>
                  <span className="block text-sm text-muted">{bidi(a.ar)}</span>
                </Link>
              ))}
            </Sec>
          )}
          <Sec id="sum" t="الخلاصة">
            <p className="text-lg font-semibold">
              <Rich>{l.summary}</Rich>
            </p>
            <div className="flex flex-wrap gap-2">
              {l.terms.map(t => (
                <Link key={t} className="tag !text-[.82rem] hover:text-text" to={`/library?t=${t}`}>
                  <bdi>{termById[t].abbr ?? termById[t].en}</bdi>
                </Link>
              ))}
            </div>
          </Sec>
          {qs.length > 0 && (
            <Sec id="quiz" t="تحقق من فهمك">
              <div className="space-y-6">
                {qs.map((q, k) => (
                  <Practice key={q.id} q={q} n={k + 1} />
                ))}
              </div>
              <Link className="inline-block font-bold text-bluet hover:underline" to={`/bank?l=${l.id}`}>
                كل أسئلة هذا الدرس ({all})
              </Link>
            </Sec>
          )}
          <Sec id="src" t="المصدر" k="lecture">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {l.src.flatMap(s =>
                s.slides.map(n => (
                  <Link
                    key={s.course + n}
                    to={`/slides/${s.course}/${n}`}
                    className="overflow-hidden rounded-xl border border-line hover:border-blue"
                  >
                    <img
                      src={slideUrl(s.course, n, true)}
                      alt=""
                      loading="lazy"
                      width={320}
                      height={180}
                      className="w-full"
                    />
                    <span className="block px-3 py-1.5 text-sm">
                      <bdi>{courseById[s.course].titleEn}</bdi>، شريحة {n}
                    </span>
                  </Link>
                )),
              )}
            </div>
          </Sec>
          <div className="xl:hidden lg:hidden">{noteBox}</div>
          <nav aria-label="التنقل بين الدروس" className="flex flex-wrap justify-between gap-3">
            {prev ? (
              <Link className="btn !h-auto" to={`/lesson/${prev.id}`}>
                <ArrowRight size={17} />
                {bidi(prev.titleAr)}
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link className="btn !h-auto" to={`/lesson/${next.id}`}>
                {bidi(next.titleAr)}
                <ArrowLeft size={17} />
              </Link>
            )}
          </nav>
        </div>
        <aside className="max-lg:hidden">
          <div className="sticky top-24 space-y-5">
            <nav aria-label="أقسام الدرس">
              <p className="mb-1 font-bold">في هذا الدرس</p>
              <ul>
                {secs.map(([s, t]) => (
                  <li key={s}>
                    <button
                      aria-current={cur === s ? 'true' : undefined}
                      onClick={() => jump(s)}
                      className={`py-0.5 text-start text-[.88rem] ${cur === s ? 'font-bold text-bluet' : 'text-muted hover:text-text'}`}
                    >
                      {t}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
            {noteBox}
          </div>
        </aside>
      </div>
    </Page>
  )
}
