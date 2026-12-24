import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle2, Plus, Radar, Trash2, XCircle } from 'lucide-react'
import { Note, Seg, Slider, Table, bidi } from '../components/ui'
import { CH24, CH5, WIDE, conflicts, freqOf, type APNode, type Conflict } from '../lib/channels'
import { setState, useStore } from '../lib/store'
import { AP } from '../components/Diagram'
import { Edu, Lab, Plot, tx } from './kit'

type Band = '2.4' | '5'
const ap = (id: number, x: number, y: number, ch: number, r = 120): APNode => ({
  id: String(id),
  name: `AP${id}`,
  x,
  y,
  r,
  ch,
})
const FREE24 = [ap(1, 230, 210, 1), ap(2, 390, 210, 3), ap(3, 550, 210, 6)],
  FREE5 = [ap(1, 230, 210, 36), ap(2, 390, 210, 36), ap(3, 550, 210, 100)]
interface Challenge {
  id: string
  title: string
  goal: string
  band: Band
  width: number
  aps: APNode[]
  check: (a: APNode[], w: number, c: Conflict[]) => [string, boolean][]
}
const hit = (c: Conflict[], r: string) => c.filter(x => x.coverage && x.rel === r).length
export const CHALLENGES: Challenge[] = [
  {
    id: 'ch-3ap',
    title: 'ثلاث نقاط متراكبة',
    goal: 'ثلاث نقاط وصول تتداخل تغطيتها على 2.4 GHz. وزّع القنوات دون ACI ولا CCI.',
    band: '2.4',
    width: 22,
    aps: [ap(1, 270, 160, 3), ap(2, 430, 160, 6), ap(3, 350, 285, 9)],
    check: (_, __, c) => [
      ['لا يوجد ACI', !hit(c, 'aci')],
      ['لا يوجد CCI بين تغطيات متراكبة', !hit(c, 'cci')],
    ],
  },
  {
    id: 'ch-reuse',
    title: 'إعادة استخدام القنوات',
    goal: 'ست نقاط وصول وثلاث قنوات غير متراكبة فقط. أعد استخدامها دون أن تتجاور قناتان متماثلتان.',
    band: '2.4',
    width: 22,
    aps: [
      ap(1, 180, 130, 6, 95),
      ap(2, 330, 130, 6, 95),
      ap(3, 480, 130, 6, 95),
      ap(4, 255, 260, 1, 95),
      ap(5, 405, 260, 1, 95),
      ap(6, 555, 260, 4, 95),
    ],
    check: (_, __, c) => [
      ['لا يوجد ACI', !hit(c, 'aci')],
      ['لا تتجاور قناتان متماثلتان', !hit(c, 'cci')],
    ],
  },
  {
    id: 'ch-dfs',
    title: 'أوسع عرض دون DFS',
    goal: 'أربع نقاط متراكبة بالكامل على 5 GHz. استخدم أوسع عرض ممكن دون DFS ودون تداخل.',
    band: '5',
    width: 20,
    aps: [ap(1, 300, 170, 36, 140), ap(2, 430, 170, 36, 140), ap(3, 300, 270, 52, 140), ap(4, 430, 270, 100, 140)],
    check: (a, w, c) => [
      ['لا يوجد تداخل', !hit(c, 'cci') && !hit(c, 'aci')],
      ['لا تُستخدم قنوات DFS', a.every(x => !dfsIn(x.ch, w))],
      ['العرض هو الأوسع الممكن', w === 40],
    ],
  },
]
const members = (ch: number, w: number) => (w === 20 ? [ch] : Object.values(WIDE[w]).find(m => m.includes(ch)))
const dfsIn = (ch: number, w: number) => (members(ch, w) ?? [ch]).some(m => CH5.find(c => c.n === m)?.dfs)
const conf5 = (a: APNode[], w: number): Conflict[] =>
  conflicts(a).map(c => {
    const x = members(a.find(q => q.id === c.a)!.ch, w)!,
      y = members(a.find(q => q.id === c.b)!.ch, w)!
    return { ...c, rel: x.some(m => y.includes(m)) ? 'cci' : 'none' }
  })
const COLORS = ['#3b82f6', '#f59e0b', '#22c55e', '#e05fb0', '#06b6d4', '#a78bfa', '#ef4444', '#84cc16']

export default function ChannelsLab() {
  const [q, set] = useSearchParams(),
    chId = q.get('ch'),
    chal = CHALLENGES.find(c => c.id === chId)
  const band: Band = chal?.band ?? (q.get('band') === '5' ? '5' : '2.4')
  return (
    <Inner
      key={`${chId}-${band}`}
      band={band}
      chal={chal}
      setBand={b => set(b === '5' ? { band: '5' } : {}, { replace: true })}
      pick={id => set(id ? { ch: id } : {}, { replace: true })}
    />
  )
}
function Inner({
  band,
  chal,
  setBand,
  pick,
}: {
  band: Band
  chal?: Challenge
  setBand: (b: Band) => void
  pick: (id?: string) => void
}) {
  const done = useStore(s => s.challenges)
  const [aps, setAps] = useState<APNode[]>(chal?.aps ?? (band === '5' ? FREE5 : FREE24)),
    [w, setW] = useState(chal?.width ?? (band === '5' ? 20 : 22)),
    [sel, setSel] = useState('1'),
    [msg, setMsg] = useState(''),
    [checked, setChecked] = useState<[string, boolean][] | null>(null)
  const svg = useRef<SVGSVGElement>(null),
    drag = useRef<string | null>(null)
  const list = band === '5' ? CH5.filter(c => members(c.n, w)) : CH24,
    cur = aps.find(a => a.id === sel) ?? aps[0]
  const cf = useMemo(() => (band === '5' ? conf5(aps, w) : conflicts(aps, w)), [aps, w, band])
  const bad = cf.filter(c => c.coverage && c.rel !== 'none')
  const upd = (id: string, p: Partial<APNode>) => {
    setAps(a => a.map(x => (x.id === id ? { ...x, ...p } : x)))
    setChecked(null)
    setMsg('')
  }
  const move = (id: string, x: number, y: number) =>
    upd(id, { x: Math.max(30, Math.min(740, x)), y: Math.max(40, Math.min(380, y)) })
  const pt = (e: React.PointerEvent) =>
    new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse())
  const setWidth = (v: number) => {
    setW(v)
    setChecked(null)
    setAps(a => a.map(x => (members(x.ch, v) || band !== '5' ? x : { ...x, ch: 36 })))
  }
  const check = () => {
    const r = chal!.check(aps, w, cf)
    setChecked(r)
    if (r.every(x => x[1])) setState(s => ({ challenges: { ...s.challenges, [chal!.id]: Date.now() } }))
  }
  const radar = () => {
    const d = aps.filter(a => dfsIn(a.ch, w))
    if (!d.length) return setMsg('لا توجد نقطة على قناة DFS، فلا يتأثر أحد.')
    setAps(a => a.map(x => (dfsIn(x.ch, w) ? { ...x, ch: 36 } : x)))
    setMsg(
      `رُصد رادار: غادرت ${d.map(x => `${x.name} (ch ${x.ch})`).join('، ')} إلى القناة 36 فورًا، ولا تعود قبل 30 دقيقة. راقب التداخل الجديد على القناة 36.`,
    )
  }
  const lo = band === '5' ? 5160 : 2395,
    hi = band === '5' ? 5845 : 2500,
    X = (f: number) => 30 + ((f - lo) / (hi - lo)) * 710
  const span = (a: APNode) => {
    if (band === '5') {
      const m = members(a.ch, w)!.map(freqOf)
      return [Math.min(...m) - 10, Math.max(...m) + 10]
    }
    return [freqOf(a.ch) - w / 2, freqOf(a.ch) + w / 2]
  }
  return (
    <Lab
      controls={
        <>
          {!chal && (
            <Seg
              label="النطاق"
              value={band}
              onChange={setBand}
              items={[
                { id: '2.4', label: '2.4 GHz' },
                { id: '5', label: '5 GHz' },
              ]}
            />
          )}
          <label className="block text-sm font-semibold">
            عرض القناة
            <select className="inp mt-1" value={w} onChange={e => setWidth(Number(e.target.value))}>
              {(band === '5' ? [20, 40, 80, 160] : [22, 20]).map(x => (
                <option key={x} value={x}>
                  {x} MHz{band === '2.4' ? (x === 22 ? ' (DSSS)' : ' (OFDM)') : ''}
                </option>
              ))}
            </select>
          </label>
          <div className="space-y-2">
            {aps.map((a, i) => (
              <div
                key={a.id}
                className={`flex items-center gap-2 rounded-lg border p-2 ${a.id === cur?.id ? 'border-blue' : 'border-line'}`}
                onFocus={() => setSel(a.id)}
              >
                <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: COLORS[i] }} />
                <b className="font-en shrink-0 whitespace-nowrap">{a.name}</b>
                <select
                  aria-label={`قناة ${a.name}`}
                  className="inp !min-h-9 !py-1"
                  value={a.ch}
                  onChange={e => upd(a.id, { ch: Number(e.target.value) })}
                >
                  {list.map(c => (
                    <option key={c.n} value={c.n}>
                      ch {c.n}
                      {band === '5' && dfsIn(c.n, w) ? ' (DFS)' : ''}
                    </option>
                  ))}
                </select>
                {!chal && aps.length > 1 && (
                  <button
                    className="btn btn-g btn-i shrink-0"
                    aria-label={`حذف ${a.name}`}
                    onClick={() => setAps(aps.filter(x => x.id !== a.id))}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
          {!chal && (
            <>
              <button
                className="btn w-full"
                disabled={aps.length >= 8}
                onClick={() => {
                  const n = Math.max(...aps.map(a => Number(a.id))) + 1
                  setAps([...aps, ap(n, 120 + n * 60, 110, band === '5' ? 36 : 1)])
                  setSel(String(n))
                }}
              >
                <Plus size={17} />
                إضافة نقطة وصول
              </button>
              {cur && (
                <Slider
                  label={`نطاق تغطية ${cur.name}`}
                  value={cur.r}
                  min={50}
                  max={200}
                  step={5}
                  onChange={r => upd(cur.id, { r })}
                />
              )}
            </>
          )}
          {band === '5' && !chal && (
            <button className="btn w-full" onClick={radar}>
              <Radar size={17} />
              محاكاة رصد رادار
            </button>
          )}
          {chal && (
            <div className="flex gap-2">
              <button className="btn btn-p flex-1" onClick={check}>
                تحقق من الحل
              </button>
              <button className="btn" onClick={() => pick()}>
                خروج
              </button>
            </div>
          )}
        </>
      }
      foot={
        <Edu>
          حدود التغطية تقديرية؛ أثر <bdi>CCI</bdi> يمتد فعليًا أبعد من نطاق الخدمة. القنوات <bdi>12–14</bdi> وقنوات{' '}
          <bdi>DFS</bdi> والقدرات المسموحة تختلف بحسب قانون الدولة.
        </Edu>
      }
    >
      <div className="grid gap-2 sm:grid-cols-3">
        {CHALLENGES.map(c => (
          <button
            key={c.id}
            aria-pressed={chal?.id === c.id}
            className={`btn !h-auto !justify-start text-start ${chal?.id === c.id ? 'btn-on' : ''}`}
            onClick={() => pick(c.id)}
          >
            {done[c.id] ? <CheckCircle2 size={18} className="shrink-0 text-okt" /> : null}
            <span>
              <span className="block text-xs text-muted">تحدٍّ{done[c.id] ? ' (أُنجز)' : ''}</span>
              {c.title}
            </span>
          </button>
        ))}
      </div>
      {chal && <Note>{bidi(chal.goal)}</Note>}
      {checked && (
        <Note tone={checked.every(x => x[1]) ? 'ok' : 'err'}>
          <p className="font-bold">{checked.every(x => x[1]) ? 'أحسنت، الحل صحيح.' : 'لم يكتمل الحل بعد.'}</p>
          <ul>
            {checked.map(([t, ok]) => (
              <li key={t} className="flex items-center gap-2">
                {ok ? <CheckCircle2 size={16} className="text-okt" /> : <XCircle size={16} className="text-errt" />}
                {bidi(t)}
              </li>
            ))}
          </ul>
        </Note>
      )}
      {msg && <Note tone="warn">{bidi(msg)}</Note>}
      <div className="overflow-hidden rounded-xl border border-line bg-bg2">
        <svg
          ref={svg}
          viewBox="0 0 770 420"
          direction="ltr"
          className="block w-full touch-none select-none"
          aria-label="مخطط الطابق"
          onPointerMove={e => {
            if (drag.current) {
              const p = pt(e)
              move(drag.current, p.x, p.y)
            }
          }}
          onPointerUp={() => {
            drag.current = null
          }}
          onPointerLeave={() => {
            drag.current = null
          }}
        >
          <defs>
            <pattern id="gr" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M40 0H0V40" fill="none" stroke="var(--line)" strokeWidth=".7" />
            </pattern>
          </defs>
          <rect width="770" height="420" fill="url(#gr)" />
          {aps.map((a, i) => (
            <circle
              key={a.id}
              cx={a.x}
              cy={a.y}
              r={a.r}
              fill={COLORS[i]}
              fillOpacity={0.15}
              stroke={COLORS[i]}
              strokeWidth={a.id === cur?.id ? 2.5 : 1.2}
            />
          ))}
          {bad.map(c => {
            const a = aps.find(x => x.id === c.a)!,
              b = aps.find(x => x.id === c.b)!
            return (
              <g key={c.a + c.b}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={c.rel === 'aci' ? 'var(--err)' : 'var(--warn)'}
                  strokeWidth={3}
                  strokeDasharray={c.rel === 'aci' ? '4 5' : '10 5'}
                />
                <text
                  x={(a.x + b.x) / 2}
                  y={(a.y + b.y) / 2 - 7}
                  textAnchor="middle"
                  fontSize={13}
                  fontWeight={700}
                  fill={c.rel === 'aci' ? 'var(--err-t)' : 'var(--warn-t)'}
                >
                  {c.rel.toUpperCase()}
                </text>
              </g>
            )
          })}
          {aps.map((a, i) => (
            <g
              key={a.id}
              role="button"
              tabIndex={0}
              aria-label={`${a.name}، القناة ${a.ch}. حرّكها بالأسهم`}
              style={{ cursor: chal ? 'pointer' : 'grab' }}
              onFocus={() => setSel(a.id)}
              onPointerDown={e => {
                setSel(a.id)
                if (!chal) {
                  drag.current = a.id
                  e.preventDefault()
                }
              }}
              onKeyDown={e => {
                const d = (
                  { ArrowUp: [0, -10], ArrowDown: [0, 10], ArrowLeft: [-10, 0], ArrowRight: [10, 0] } as Record<
                    string,
                    number[]
                  >
                )[e.key]
                if (d && !chal) {
                  e.preventDefault()
                  move(a.id, a.x + d[0], a.y + d[1])
                }
              }}
            >
              <circle cx={a.x} cy={a.y} r={32} fill="transparent" />
              <AP x={a.x} y={a.y} label={`${a.name}, ch ${a.ch}`} c={COLORS[i]} />
            </g>
          ))}
        </svg>
      </div>
      <Note tone={bad.length ? 'warn' : 'ok'}>
        {!bad.length ? (
          'لا يوجد تداخل بين التغطيات المتراكبة.'
        ) : (
          <ul className="space-y-1">
            {bad.map(c => (
              <li key={c.a + c.b}>
                <b>
                  <bdi>
                    AP{c.a} ↔ AP{c.b}: {c.rel.toUpperCase()}
                  </bdi>
                </b>{' '}
                {c.rel === 'cci'
                  ? 'قناة مشتركة: تتناوبان على الوسط نفسه فينخفض نصيب كل جهاز.'
                  : 'قناتان متراكبتان جزئيًا: كل منهما ضوضاء للأخرى، وهو أسوأ من مشاركة القناة عادة.'}
              </li>
            ))}
          </ul>
        )}
      </Note>
      <Plot vb="0 0 770 190" label="الطيف المستخدم">
        {band === '2.4'
          ? CH24.map(c => (
              <text key={c.n} {...tx} fontSize={11} x={X(c.f)} y={174} textAnchor="middle">
                {c.n}
              </text>
            ))
          : CH5.map(c => (
              <g key={c.n}>
                <rect
                  x={X(c.f - 9)}
                  y={152}
                  width={X(c.f + 9) - X(c.f - 9)}
                  height={6}
                  fill={c.dfs ? 'var(--warn)' : 'var(--ok)'}
                />
                <text {...tx} fontSize={9.5} x={X(c.f)} y={174} textAnchor="middle">
                  {c.n}
                </text>
              </g>
            ))}
        <line x1={20} x2={750} y1={150} y2={150} stroke="var(--line2)" />
        {aps.map((a, i) => {
          const [l, r] = span(a).map(X),
            k = Math.min(16, (r - l) / 4),
            top = 60 + i * 7
          return (
            <g key={a.id}>
              <path
                d={`M${l} 150Q${l + 2} ${top} ${l + k} ${top}H${r - k}Q${r - 2} ${top} ${r} 150Z`}
                fill={COLORS[i]}
                fillOpacity={0.22}
                stroke={COLORS[i]}
                strokeWidth={2}
              />
              <text
                x={(l + r) / 2}
                y={50 - (i % 4) * 12}
                textAnchor="middle"
                fontSize={12}
                fontWeight={700}
                fill="var(--text)"
              >
                {a.name}
              </text>
            </g>
          )
        })}
      </Plot>
      {band === '5' && (
        <>
          <p className="text-sm text-muted">
            البرتقالي قنوات <bdi>DFS</bdi>، والأخضر بلا <bdi>DFS</bdi> (الولايات المتحدة، وفق الشريحة 12).
          </p>
          <Table
            t={{
              caption: 'أنطقة UNII',
              head: ['النطاق', 'القنوات 20 MHz', 'DFS'],
              rows: (['UNII-1', 'UNII-2a', 'UNII-2c', 'UNII-3'] as const).map(b => {
                const c = CH5.filter(x => x.band === b)
                return [b, c.map(x => x.n).join(', '), c[0].dfs ? 'مطلوب' : 'لا']
              }),
            }}
          />
        </>
      )}
    </Lab>
  )
}
