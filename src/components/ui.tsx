import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import katex from 'katex'
import { Check, Copy, Presentation, Star, X } from 'lucide-react'
import type { ContentKind, CourseId, DataTable, Source } from '../data/types'
import { courseById } from '../data/courses'
import { toggleMark, useStore } from '../lib/store'

export function Tex({ children, block }: { children: string; block?: boolean }) {
  return (
    <span
      dir="ltr"
      className={block ? 'block' : 'inline-block'}
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(children, { throwOnError: false, displayMode: !!block }),
      }}
    />
  )
}

const LTR = /[A-Za-z0-9λµ+−≈][A-Za-z0-9λµ₀-₉⁰-⁹⁻¹²³ .,:;×÷=+−\-/()%°_→↔–<>≈≥≤²|"'&#…[\]]*/g
/** Isolates Latin/number runs so formulas and units keep their order inside Arabic text. */
export function bidi(s: string): ReactNode[] {
  if (!/[\u0600-\u06ff]/.test(s))
    return [
      <bdi key="a" dir="ltr">
        {s}
      </bdi>,
    ]
  const out: ReactNode[] = []
  let last = 0
  for (const m of s.matchAll(LTR)) {
    if (m.index < last) continue
    let run = m[0],
      depth = 0
    for (let i = 0; i < run.length; i++) {
      if (run[i] === '(') depth++
      if (run[i] === ')' && --depth < 0) {
        run = run.slice(0, i)
        depth = 0
        break
      }
    }
    if (depth > 0) run = run.slice(0, run.lastIndexOf('('))
    run = run.replace(/[\s.,:;|–→&…"']+$/, '')
    if (!run) continue
    out.push(
      s.slice(last, m.index),
      <bdi key={m.index} dir="ltr">
        {run}
      </bdi>,
    )
    last = m.index + run.length
  }
  out.push(s.slice(last))
  return out
}
/** Minimal inline markup: **bold** and $math$. */
export function Rich({ children }: { children: string }) {
  return (
    <>
      {children.split(/(\*\*[^*]+\*\*|\$[^$]+\$)/).map((p, i) =>
        p.startsWith('**') ? (
          <strong key={i} className="text-cyant">
            {bidi(p.slice(2, -2))}
          </strong>
        ) : p.startsWith('$') && p.length > 2 ? (
          <Tex key={i}>{p.slice(1, -1)}</Tex>
        ) : (
          <Fragment key={i}>{bidi(p)}</Fragment>
        ),
      )}
    </>
  )
}
export const En = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <span dir="ltr" className={`font-en inline-block ${className}`}>
    {children}
  </span>
)

export const KINDS: Record<ContentKind, { label: string; cls: string }> = {
  lecture: { label: 'محتوى المحاضرة', cls: 'text-bluet bg-blue/15' },
  simple: { label: 'شرح مبسط', cls: 'text-cyant bg-cyan/15' },
  example: { label: 'مثال', cls: 'text-okt bg-ok/15' },
  extra: { label: 'إضافة توضيحية', cls: 'text-viot bg-viot/15' },
  assignment: { label: 'حل تكليف', cls: 'text-warnt bg-warn/15' },
  warning: { label: 'ملاحظة علمية', cls: 'text-errt bg-err/15' },
}
export const KindTag = ({ k }: { k: ContentKind }) => <span className={`tag ${KINDS[k].cls}`}>{KINDS[k].label}</span>
export const srcText = (s: Source) =>
  `${courseById[s.course].titleEn}، ${s.slides.length > 1 ? 'الشرائح' : 'شريحة'} ${s.slides.join('، ')}`
export function Src({ s }: { s: Source | Source[] }) {
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {(Array.isArray(s) ? s : [s]).map((x, i) => (
        <Link
          key={i}
          to={`/slides/${x.course}/${x.slides[0]}`}
          title="افتح الشريحة الأصلية"
          className="tag hover:text-text"
        >
          <Presentation size={13} aria-hidden />
          <span>
            <bdi className="font-en">{courseById[x.course].titleEn}</bdi>، {x.slides.length > 1 ? 'الشرائح' : 'شريحة'}{' '}
            {x.slides.join('، ')}
          </span>
        </Link>
      ))}
    </span>
  )
}

export function Page({
  title,
  sub,
  actions,
  children,
}: {
  title: string
  sub?: string
  actions?: ReactNode
  children: ReactNode
}) {
  useEffect(() => {
    document.title = `${title} | WIFI Academy`
  }, [title])
  return (
    <div className="pop mx-auto w-full max-w-[1280px] px-4 py-6 md:px-7">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-[1.7rem]">{title}</h1>
          {sub && <p className="mt-1 max-w-[70ch] text-muted">{bidi(sub)}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  )
}
export const Card = ({
  children,
  className = '',
  ...r
}: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) => (
  <div className={`card p-4 md:p-5 ${className}`} {...r}>
    {children}
  </div>
)
export const Bar = ({ v, label, tone = 'bg-blue' }: { v: number; label: string; tone?: string }) => (
  <div
    role="progressbar"
    aria-label={label}
    aria-valuenow={v}
    aria-valuemin={0}
    aria-valuemax={100}
    className="h-2 overflow-hidden rounded-full bg-card2"
  >
    <div className={`h-full rounded-full ${tone}`} style={{ width: `${v}%` }} />
  </div>
)
export const Empty = ({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) => (
  <div className="card border-dashed p-8 text-center">
    <p className="font-bold">{title}</p>
    {children && <p className="mx-auto mt-1 max-w-[50ch] text-muted">{children}</p>}
    {action && <div className="mt-4 flex justify-center">{action}</div>}
  </div>
)
export const Note = ({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'err' | 'ok' }) => (
  <div
    role={tone === 'err' ? 'alert' : undefined}
    className={`rounded-xl px-4 py-3 text-[.92rem] ${{ info: 'bg-blue/10', warn: 'bg-warn/10', err: 'bg-err/10', ok: 'bg-ok/10' }[tone]}`}
  >
    {children}
  </div>
)

export function Table({ t, className = '' }: { t: DataTable; className?: string }) {
  return (
    <figure
      className={`overflow-x-auto rounded-xl border border-line ${className}`}
      tabIndex={0}
      aria-label={t.caption ?? 'جدول'}
    >
      <table className="tbl">
        {t.caption && (
          <caption className="px-3 py-2 text-start text-sm font-bold">
            <Rich>{t.caption}</Rich>
          </caption>
        )}
        <thead>
          <tr>
            {t.head.map((h, i) => (
              <th key={i} scope="col">
                {bidi(h)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {t.rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) =>
                j === 0 ? (
                  <th key={j} scope="row" className="font-semibold">
                    {bidi(c)}
                  </th>
                ) : (
                  <td key={j}>{bidi(c)}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  show,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  onChange: (v: number) => void
  show?: string
}) {
  const id = useId()
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <label htmlFor={id} className="font-semibold">
          {bidi(label)}
        </label>
        <output htmlFor={id} dir="ltr" className="font-mono text-cyant">
          {show ?? `${String(value).replace('-', '−')} ${unit}`}
        </output>
      </div>
      <input
        id={id}
        dir="ltr"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
      />
    </div>
  )
}
export function Seg<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: { id: T; label: string }[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {items.map(i => (
        <button
          key={i.id}
          aria-pressed={value === i.id}
          className={`btn ${value === i.id ? 'btn-on' : ''}`}
          onClick={() => onChange(i.id)}
        >
          <span>{bidi(i.label)}</span>
        </button>
      ))}
    </div>
  )
}
export function Star2({ m }: { m: { ref: string; title: string; to: string; kind: string } }) {
  const on = useStore(s => s.marks.some(x => x.ref === m.ref))
  return (
    <button
      className={`btn btn-g btn-i ${on ? '!text-warnt' : ''}`}
      aria-pressed={on}
      aria-label={on ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
      title={on ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
      onClick={() => toggleMark(m)}
    >
      <Star size={18} fill={on ? 'currentColor' : 'none'} />
    </button>
  )
}
export async function copyText(t: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(t)
    return true
  } catch {
    const a = document.createElement('textarea')
    a.value = t
    a.style.position = 'fixed'
    a.style.opacity = '0'
    document.body.append(a)
    a.select()
    const ok = document.execCommand('copy')
    a.remove()
    return ok
  }
}
export function CopyBtn({ text, label = 'نسخ' }: { text: string; label?: string }) {
  const [s, set] = useState<'' | 'ok' | 'bad'>('')
  useEffect(() => {
    if (s) {
      const t = setTimeout(() => set(''), 1800)
      return () => clearTimeout(t)
    }
  }, [s])
  return (
    <button className="btn btn-g" onClick={async () => set((await copyText(text)) ? 'ok' : 'bad')}>
      {s === 'ok' ? <Check size={17} /> : <Copy size={17} />}
      <span aria-live="polite">{s === 'ok' ? 'تم النسخ' : s === 'bad' ? 'تعذر النسخ' : label}</span>
    </button>
  )
}
export function Modal({
  title,
  onClose,
  children,
  wide,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={e => {
        e.preventDefault()
        onClose()
      }}
      onClick={e => {
        if (e.target === ref.current) onClose()
      }}
      className={`card m-auto max-h-[88dvh] w-[calc(100%-1.5rem)] p-0 text-text backdrop:bg-black/60 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
    >
      <div className="p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg">{bidi(title)}</h2>
          <button className="btn btn-g btn-i" aria-label="إغلاق" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function download(name: string, text: string, type = 'text/plain') {
  const u = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }))
  const a = document.createElement('a')
  a.href = u
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(u), 2000)
}
const pad = (n: number) => String(n).padStart(2, '0')
export const slideUrl = (c: CourseId, n: number, thumb = false) => `./slides/${c}/${pad(n)}${thumb ? '.t' : ''}.webp`
export const SlideImg = ({ c, n, className = '' }: { c: CourseId; n: number; className?: string }) => (
  <img
    src={slideUrl(c, n)}
    alt={`${courseById[c].titleEn}, slide ${n}`}
    loading="lazy"
    width={1600}
    height={900}
    className={`h-auto w-full rounded-xl border border-line ${className}`}
  />
)
export const fmtDate = (t: number) =>
  new Intl.DateTimeFormat('ar', { dateStyle: 'medium', timeStyle: 'short', numberingSystem: 'latn' }).format(t)
export const num = (n: number, one: string, two: string, few: string, many: string) =>
  n === 1 ? one : n === 2 ? two : `${n} ${n >= 3 && n <= 10 ? few : many}`
