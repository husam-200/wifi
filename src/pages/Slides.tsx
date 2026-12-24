import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Maximize, Minimize, Search, ZoomIn, ZoomOut } from 'lucide-react'
import { CopyBtn, Card, KindTag, Page, Seg, Star2, bidi, slideUrl } from '../components/ui'
import { COURSES, courseById } from '../data/courses'
import { LESSONS } from '../data/lessons'
import type { CourseId } from '../data/types'
import { norm, slidesOf } from '../lib/search'
import { saveNote, setState, useStore } from '../lib/store'

export default function Slides() {
  const { course, n } = useParams()
  const last = useStore(s => Object.entries(s.slides).sort((a, b) => b[1] - a[1])[0]?.[0])
  if (!course) return <Navigate to={`/slides/${last ?? 'principles/1'}`} replace />
  const c = courseById[course as CourseId],
    k = Number(n ?? 1)
  if (!c || !slidesOf(c.id).some(s => s.n === k)) return <Navigate to="/slides/principles/1" replace />
  return <Viewer key={c.id} c={c.id} n={k} />
}
function Viewer({ c, n }: { c: CourseId; n: number }) {
  const nav = useNavigate(),
    all = slidesOf(c),
    s = all.find(x => x.n === n)!,
    seen = useStore(x => x.slides),
    ref = `slide:${c}/${n}`,
    to = `/slides/${c}/${n}`
  const [zoom, setZoom] = useState(1),
    [q, setQ] = useState(''),
    [full, setFull] = useState(false),
    stage = useRef<HTMLDivElement>(null),
    strip = useRef<HTMLDivElement>(null)
  const list = useMemo(() => {
    const t = norm(q).trim()
    return t ? all.filter(x => norm([x.title, ...x.text, ...x.tables.flat(2), x.notes].join(' ')).includes(t)) : all
  }, [q, all])
  const go = (k: number) => {
    const m = Math.max(1, Math.min(all.length, k))
    if (m !== n) nav(`/slides/${c}/${m}`, { replace: true })
  }
  const lessons = LESSONS.filter(l => l.src.some(x => x.course === c && x.slides.includes(n)))
  useEffect(() => {
    setState(x => ({ slides: { ...x.slides, [`${c}/${n}`]: Date.now() } }))
    // Scroll the strip only; scrollIntoView would also move the page on phones.
    const s = strip.current
    const el = s?.querySelector<HTMLElement>(`[data-n="${n}"]`)
    if (!s || !el) return
    const a = s.getBoundingClientRect()
    const b = el.getBoundingClientRect()
    if (b.top < a.top || b.bottom > a.bottom) s.scrollTop += b.top - a.top - a.height / 2 + b.height / 2
    if (b.left < a.left || b.right > a.right) s.scrollLeft += b.left - a.left - a.width / 2 + b.width / 2
  }, [c, n])
  useEffect(() => {
    const f = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select,dialog')) return
      if (e.key === 'ArrowLeft' || e.key === 'PageDown') go(n + 1)
      if (e.key === 'ArrowRight' || e.key === 'PageUp') go(n - 1)
      if (e.key === '+' || e.key === '=') setZoom(z => Math.min(3, z + 0.25))
      if (e.key === '-') setZoom(z => Math.max(1, z - 0.25))
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  })
  return (
    <Page
      title="المحاضرات الأصلية"
      sub="صور الشرائح من ملفات الدكتور كما هي، بأرقامها الأصلية."
      actions={
        <Seg
          label="المحاضرة"
          value={c}
          onChange={x => nav(`/slides/${x}/1`)}
          items={COURSES.map(x => ({ id: x.id, label: x.titleEn }))}
        />
      }
    >
      <div className="grid gap-5 lg:grid-cols-[190px_minmax(0,1fr)]">
        <div className="min-w-0 max-lg:order-2">
          <label className="relative mb-3 block">
            <span className="sr-only">البحث في نصوص الشرائح</span>
            <Search size={16} className="absolute start-3 top-3.5 text-muted" />
            <input className="inp !ps-9" value={q} onChange={e => setQ(e.target.value)} placeholder="ابحث في الشرائح" />
          </label>
          <div ref={strip} className="flex gap-2 overflow-auto pb-2 lg:h-[62dvh] lg:flex-col lg:pe-1">
            {list.map(x => (
              <button
                key={x.n}
                data-n={x.n}
                onClick={() => go(x.n)}
                aria-current={x.n === n ? 'true' : undefined}
                aria-label={`شريحة ${x.n}: ${x.title}`}
                className={`relative w-36 shrink-0 overflow-hidden rounded-lg border-2 lg:w-full ${x.n === n ? 'border-blue' : 'border-line hover:border-line2'}`}
              >
                <img
                  src={slideUrl(c, x.n, true)}
                  alt=""
                  loading="lazy"
                  width={320}
                  height={180}
                  className={`w-full ${x.hidden ? 'opacity-55' : ''}`}
                />
                <span className="absolute bottom-1 start-1 rounded bg-black/75 px-1.5 text-xs font-bold text-white">
                  {x.n}
                  {x.hidden && ' مخفية'}
                  {seen[`${c}/${x.n}`] && x.n !== n ? ' ✓' : ''}
                </span>
              </button>
            ))}
            {!list.length && <p className="text-sm text-muted">لا توجد شريحة فيها هذا النص.</p>}
          </div>
        </div>
        <div className="min-w-0 space-y-4">
          <div ref={stage} className="overflow-hidden rounded-xl border border-line bg-bg2">
            <div
              className={`overflow-auto ${full ? 'h-[calc(100dvh-60px)]' : ''}`}
              dir="ltr"
              tabIndex={0}
              aria-label="الشريحة"
            >
              <img
                src={slideUrl(c, n)}
                alt={s.title || `Slide ${n}`}
                width={1600}
                height={900}
                className="mx-auto block h-auto max-w-none"
                style={{
                  width: `${zoom * 100}%`,
                  ...(full && zoom === 1
                    ? { width: 'auto', maxWidth: '100%', height: '100%', objectFit: 'contain' }
                    : {}),
                }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-1 border-t border-line p-2">
              <button className="btn btn-i" aria-label="الشريحة السابقة" disabled={n === 1} onClick={() => go(n - 1)}>
                <ChevronRight size={19} />
              </button>
              <label className="flex items-center gap-2 text-sm">
                <span className="sr-only">رقم الشريحة</span>
                <select className="inp !w-auto !py-1" value={n} onChange={e => go(Number(e.target.value))}>
                  {all.map(x => (
                    <option key={x.n} value={x.n}>
                      {x.n}
                    </option>
                  ))}
                </select>
                من {all.length}
              </label>
              <button
                className="btn btn-i"
                aria-label="الشريحة التالية"
                disabled={n === all.length}
                onClick={() => go(n + 1)}
              >
                <ChevronLeft size={19} />
              </button>
              <span className="ms-auto" />
              <button
                className="btn btn-g btn-i"
                aria-label="تصغير"
                disabled={zoom <= 1}
                onClick={() => setZoom(zoom - 0.25)}
              >
                <ZoomOut size={18} />
              </button>
              <button className="btn btn-g font-mono" onClick={() => setZoom(1)} aria-label="الحجم الأصلي">
                <bdi>{Math.round(zoom * 100)}%</bdi>
              </button>
              <button
                className="btn btn-g btn-i"
                aria-label="تكبير"
                disabled={zoom >= 3}
                onClick={() => setZoom(zoom + 0.25)}
              >
                <ZoomIn size={18} />
              </button>
              <button
                className="btn btn-g btn-i"
                aria-label={full ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                onClick={() => {
                  if (full) void document.exitFullscreen()
                  else void stage.current?.requestFullscreen?.().catch(() => {})
                }}
              >
                {full ? <Minimize size={18} /> : <Maximize size={18} />}
              </button>
              <Star2 m={{ ref, title: `${courseById[c].titleEn} ${n}: ${s.title}`, to, kind: 'شريحة' }} />
            </div>
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <Card>
              <div className="mb-2 flex items-center gap-2">
                <h2 className="flex-1">{s.title ? <bdi>{s.title}</bdi> : `شريحة ${n}`}</h2>
                <KindTag k="lecture" />
              </div>
              {s.hidden && <p className="mb-2 text-sm text-warnt">هذه الشريحة مخفية في الملف الأصلي.</p>}
              {s.blank ? (
                <p className="text-muted">شريحة فارغة في الملف الأصلي.</p>
              ) : (
                <>
                  <div dir="ltr" className="font-en max-h-72 space-y-1.5 overflow-y-auto text-left text-[.92rem]">
                    {s.text.map((t, i) => (
                      <p key={i}>{t}</p>
                    ))}
                    {s.tables.map((t, i) => (
                      <table key={i} className="tbl">
                        <tbody>
                          {t.map((r, a) => (
                            <tr key={a}>
                              {r.map((x, b) => (
                                <td key={b}>{x}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ))}
                    {!s.text.length && !s.tables.length && (
                      <p className="text-muted" dir="rtl">
                        الشريحة صورة بلا نص قابل للاستخراج.
                      </p>
                    )}
                  </div>
                  {s.text.length > 0 && <CopyBtn text={s.text.join('\n')} label="نسخ النص" />}
                </>
              )}
              {s.notes && (
                <div className="mt-3 border-t border-line pt-3">
                  <p className="text-sm font-bold">ملاحظات المحاضر في الملف</p>
                  <p dir="auto" className="whitespace-pre-line text-[.92rem]">
                    {s.notes}
                  </p>
                </div>
              )}
            </Card>
            <div className="space-y-4">
              <Card>
                <h2 className="mb-2">الشرح المرتبط</h2>
                {lessons.length ? (
                  <ul className="space-y-3">
                    {lessons.map(l => (
                      <li key={l.id}>
                        <Link className="font-bold text-bluet hover:underline" to={`/lesson/${l.id}`}>
                          {bidi(l.titleAr)}
                        </Link>
                        <p className="text-[.92rem] text-muted">{bidi(l.simple.replace(/[*$]/g, ''))}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted">{s.blank ? 'لا محتوى للشرح.' : 'شريحة عنوان أو فهرس بلا درس مستقل.'}</p>
                )}
              </Card>
              <SlideNote key={ref} r={ref} title={`${courseById[c].titleEn}، شريحة ${n}`} to={to} />
            </div>
          </div>
        </div>
      </div>
    </Page>
  )
}
function SlideNote({ r, title, to }: { r: string; title: string; to: string }) {
  const saved = useStore(s => s.notes.find(x => x.ref === r)?.text ?? ''),
    [t, setT] = useState(saved)
  useEffect(() => {
    if (t === saved) return
    const k = setTimeout(() => saveNote(r, title, to, t), 500)
    return () => clearTimeout(k)
  }, [t, saved, r, title, to])
  return (
    <Card>
      <label>
        <span className="mb-1 block font-bold">ملاحظتي على الشريحة</span>
        <textarea
          className="inp min-h-24"
          value={t}
          onChange={e => setT(e.target.value)}
          onBlur={() => {
            if (t !== saved) saveNote(r, title, to, t)
          }}
          placeholder="تُحفظ تلقائيًا"
        />
      </label>
    </Card>
  )
}
