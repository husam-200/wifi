import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react'
import { bidi } from '../components/ui'
import { getState } from '../lib/store'

const SPEEDS = [0.5, 1, 1.5, 2]
/** Step player shared by every protocol/topology simulator. */
export function usePlayer(n: number, base = 1800) {
  const [i, setI] = useState(0),
    [on, setOn] = useState(false),
    [speed, setSpeed] = useState(1)
  const last = n - 1
  useEffect(() => {
    if (!on) return
    if (i >= last) {
      setOn(false)
      return
    }
    const t = setTimeout(() => setI(x => Math.min(last, x + 1)), base / speed)
    return () => clearTimeout(t)
  }, [on, i, last, speed, base])
  return {
    i: Math.min(i, last),
    n,
    on,
    speed,
    setSpeed,
    go: (k: number) => {
      setOn(false)
      setI(Math.max(0, Math.min(last, k)))
    },
    toggle: () => {
      if (!on && i >= last) setI(0)
      setOn(!on)
    },
    restart: () => {
      setI(0)
      setOn(false)
    },
  }
}
export type Player = ReturnType<typeof usePlayer>
export function Controls({ p }: { p: Player }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="التحكم بالمحاكاة">
      <button className="btn btn-p" onClick={p.toggle}>
        {p.on ? <Pause size={17} /> : <Play size={17} />}
        {p.on ? 'إيقاف مؤقت' : 'تشغيل'}
      </button>
      <button className="btn" onClick={() => p.go(p.i - 1)} disabled={p.i === 0}>
        <ChevronRight size={17} />
        السابقة
      </button>
      <button className="btn" onClick={() => p.go(p.i + 1)} disabled={p.i === p.n - 1}>
        التالية
        <ChevronLeft size={17} />
      </button>
      <button className="btn btn-g" onClick={p.restart}>
        <RotateCcw size={17} />
        من البداية
      </button>
      <label className="flex items-center gap-2 text-sm text-muted">
        السرعة
        <select className="inp !w-auto !py-1" value={p.speed} onChange={e => p.setSpeed(Number(e.target.value))}>
          {SPEEDS.map(s => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
      </label>
      <span className="ms-auto text-sm text-muted">
        خطوة{' '}
        <bdi>
          {p.i + 1} / {p.n}
        </bdi>
      </span>
    </div>
  )
}
/** Running clock in seconds; stops when paused or when motion is disabled. */
export function useClock(on: boolean) {
  const [t, set] = useState(0),
    ref = useRef(0)
  useEffect(() => {
    if (!on) return
    let id = 0,
      prev = performance.now()
    const f = (n: number) => {
      ref.current += Math.min(0.1, (n - prev) / 1000)
      prev = n
      set(ref.current)
      id = requestAnimationFrame(f)
    }
    id = requestAnimationFrame(f)
    return () => cancelAnimationFrame(id)
  }, [on])
  return t
}
export const motionOk = () =>
  getState().settings.motion &&
  !(typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
export const Lab = ({ controls, children, foot }: { controls: ReactNode; children: ReactNode; foot?: ReactNode }) => (
  <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
    <div className="min-w-0 space-y-4">
      {children}
      {foot}
    </div>
    <div className="card space-y-4 p-4 max-lg:order-first lg:sticky lg:top-20 lg:self-start">{controls}</div>
  </div>
)
export const Read = ({ items }: { items: [string, string, string?][] }) => (
  <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-line bg-card p-4 sm:grid-cols-4">
    {items.map(([k, v, c]) => (
      <div key={k}>
        <dt className="text-sm text-muted">{bidi(k)}</dt>
        <dd dir="ltr" className={`text-end font-mono text-lg font-bold rtl:text-right ${c ?? ''}`}>
          {v}
        </dd>
      </div>
    ))}
  </dl>
)
export const Edu = ({ children }: { children: ReactNode }) => (
  <p className="text-sm text-muted">محاكاة تعليمية مبسطة. {children}</p>
)
export const Plot = ({
  vb,
  label,
  children,
  min = 480,
}: {
  vb: string
  label: string
  children: ReactNode
  min?: number
}) => (
  <div dir="ltr" className="overflow-x-auto rounded-xl border border-line bg-bg2">
    <svg viewBox={vb} direction="ltr" role="img" aria-label={label} style={{ minWidth: min }} className="block w-full">
      {children}
    </svg>
  </div>
)
export const tx = { fill: 'var(--muted)', fontSize: 12 } as const
