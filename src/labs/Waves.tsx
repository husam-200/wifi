import { useMemo, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { Note, Seg, Slider, Tex } from '../components/ui'
import {
  C_AIR,
  LEN_UNITS,
  TIME_UNITS,
  autoUnit,
  fmt,
  interferenceKind,
  periodFromFreq,
  superpose,
  wavelength,
} from '../lib/calc'
import { Edu, Lab, Plot, Read, motionOk, tx, useClock } from './kit'

const X0 = 50,
  W = 700
const path = (f: (u: number) => number, mid: number, k: number) => {
  let d = ''
  for (let i = 0; i <= W; i++) d += `${i ? 'L' : 'M'}${X0 + i} ${(mid - k * f(i / W)).toFixed(1)}`
  return d
}
const Grid = ({ h, xs, xl, amp, k }: { h: number; xs: string[]; xl: string; amp: number; k: number }) => {
  const m = h / 2
  return (
    <g>
      {xs.map((x, i) => (
        <g key={i}>
          <line
            x1={X0 + (i * W) / (xs.length - 1)}
            x2={X0 + (i * W) / (xs.length - 1)}
            y1={12}
            y2={h - 12}
            stroke="var(--line)"
          />
          <text {...tx} x={X0 + (i * W) / (xs.length - 1)} y={h + 6} textAnchor="middle">
            {x}
          </text>
        </g>
      ))}
      <line x1={X0} x2={X0 + W} y1={m} y2={m} stroke="var(--line2)" />
      {[amp, -amp].map(a => (
        <text key={a} {...tx} x={X0 - 8} y={m - a * k + 4} textAnchor="end">
          {fmt(a, 3)}
        </text>
      ))}
      <text {...tx} x={X0 + W} y={h + 24} textAnchor="end">
        {xl}
      </text>
    </g>
  )
}

export function SignalLab() {
  const [f, setF] = useState(1),
    [a, setA] = useState(5),
    [ph, setPh] = useState(0),
    [run, setRun] = useState(false),
    [ghost, setGhost] = useState(true)
  const t = useClock(run),
    hz = f * 1e6,
    T = periodFromFreq(hz)
  const wave = path(u => a * Math.sin(2 * Math.PI * (f * 4 * u + t * 0.4 * f) + (ph * Math.PI) / 180), 130, 11)
  const p = 4 * f
  return (
    <Lab
      controls={
        <>
          <Slider label="التردد f" value={f} min={0.5} max={5} step={0.1} unit="MHz" onChange={setF} />
          <Slider label="السعة A" value={a} min={0} max={10} step={0.5} unit="V" onChange={setA} />
          <Slider label="الطور φ" value={ph} min={0} max={360} step={5} unit="°" onChange={setPh} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={ghost} onChange={e => setGhost(e.target.checked)} />
            أظهر الموجة المرجعية
          </label>
          <button className="btn w-full" onClick={() => setRun(!run)}>
            {run ? <Pause size={17} /> : <Play size={17} />}
            {run ? 'إيقاف الحركة' : 'تحريك الموجة'}
          </button>
        </>
      }
      foot={
        <>
          <Note>
            زيادة <b>التردد</b> تقرّب القمم وتقصّر <bdi>T</bdi>. زيادة <b>السعة</b> تطيل الموجة رأسيًا ولا تغير{' '}
            <bdi>T</bdi>. تغيير <b>الطور</b> يزيحها أفقيًا فقط.
          </Note>
          <Edu>
            المرجع المتقطع: <bdi>1 MHz، 5 V، 0°</bdi>. الطول الموجي محسوب في الهواء بسرعة تقريبية <bdi>3×10⁸ m/s</bdi>.
          </Edu>
        </>
      }
    >
      <Plot vb="0 0 770 290" label={`موجة جيبية ترددها ${f} MHz وسعتها ${a}`}>
        <Grid h={260} xs={['0', '1', '2', '3', '4']} xl="Time (µs)" amp={10} k={11} />
        {ghost && (
          <path
            d={path(u => 5 * Math.sin(2 * Math.PI * 4 * u), 130, 11)}
            fill="none"
            stroke="var(--muted)"
            strokeDasharray="5 5"
            strokeWidth={1.4}
          />
        )}
        <path d={wave} fill="none" stroke="var(--cyan)" strokeWidth={2.8} data-testid="wave" />
      </Plot>
      <Read
        items={[
          ['التردد', `${fmt(f)} MHz`],
          ['الزمن الدوري', autoUnit(T, TIME_UNITS), 'text-cyant'],
          ['الطول الموجي', autoUnit(wavelength(C_AIR, hz), LEN_UNITS)],
          ['دورات معروضة', fmt(p, 3)],
        ]}
      />
      <Tex block>{`T=\\frac{1}{f}=\\frac{1}{${f}\\times10^{6}}=${fmt(T * 1e6, 4)}\\ \\mu s`}</Tex>
    </Lab>
  )
}

const N = 128
export function DomainsLab() {
  const [w, setW] = useState([
    { f: 3, a: 6, on: true },
    { f: 9, a: 3, on: true },
    { f: 21, a: 2, on: true },
  ])
  const col = ['var(--cyan)', 'var(--blue)', 'var(--ok)']
  const sum = (u: number) => w.reduce((s, c) => s + (c.on ? c.a * Math.sin(2 * Math.PI * c.f * u) : 0), 0)
  // The bars come from a real discrete Fourier transform of the time signal, not from the slider values.
  const dft = useMemo(
    () =>
      Array.from({ length: 33 }, (_, k) => {
        let re = 0,
          im = 0
        for (let n = 0; n < N; n++) {
          const x = w.reduce((s, c) => s + (c.on ? c.a * Math.sin((2 * Math.PI * c.f * n) / N) : 0), 0),
            p = (2 * Math.PI * k * n) / N
          re += x * Math.cos(p)
          im -= x * Math.sin(p)
        }
        return (Math.hypot(re, im) * 2) / N
      }),
    [w],
  )
  return (
    <Lab
      controls={w.map((c, i) => (
        <fieldset key={i} className="space-y-2 border-b border-line pb-3 last:border-0">
          <label
            className="flex items-center gap-2 font-bold"
            style={{ color: `var(--${['cyan', 'blue', 'ok'][i]}-t)` }}
          >
            <input
              type="checkbox"
              checked={c.on}
              onChange={e => setW(w.map((x, k) => (k === i ? { ...x, on: e.target.checked } : x)))}
            />
            المكوّن {i + 1}
          </label>
          <Slider
            label="التردد"
            value={c.f}
            min={1}
            max={30}
            unit="Hz"
            onChange={f => setW(w.map((x, k) => (k === i ? { ...x, f } : x)))}
          />
          <Slider
            label="السعة"
            value={c.a}
            min={0}
            max={8}
            step={0.5}
            onChange={a => setW(w.map((x, k) => (k === i ? { ...x, a } : x)))}
          />
        </fieldset>
      ))}
      foot={
        <>
          <Note>
            الإشارة نفسها في الرسمين. الأعلى يوضح تغير السعة مع <b>الزمن</b>، والأسفل يوضح سعة كل <b>تردد</b> داخلها.
            أطفئ مكوّنًا وشاهد عموده يختفي.
          </Note>
          <Edu>
            الأعمدة ناتجة عن حساب <bdi>DFT</bdi> فعلي لـ {N} عينة من الإشارة الظاهرة.
          </Edu>
        </>
      }
    >
      <h3 className="font-bold">
        المجال الزمني <bdi>Time Domain</bdi>
      </h3>
      <Plot vb="0 0 770 230" label="الإشارة المركبة في المجال الزمني">
        <Grid h={200} xs={['0', '0.25', '0.5', '0.75', '1']} xl="Time (s)" amp={20} k={4} />
        <path d={path(sum, 100, 4)} fill="none" stroke="var(--cyan)" strokeWidth={2.2} />
      </Plot>
      <h3 className="font-bold">
        المجال الترددي <bdi>Frequency Domain</bdi>
      </h3>
      <Plot vb="0 0 770 215" label="طيف الإشارة">
        <line x1={X0} x2={750} y1={180} y2={180} stroke="var(--line2)" />
        {[0, 5, 10, 15, 20, 25, 30].map(k => (
          <text key={k} {...tx} x={X0 + k * 22} y={196} textAnchor="middle">
            {k}
          </text>
        ))}
        <text {...tx} x={750} y={212} textAnchor="end">
          Frequency (Hz)
        </text>
        {dft.map((v, k) => {
          const i = w.findIndex(c => c.on && c.f === k)
          return (
            v > 0.05 && (
              <g key={k}>
                <rect
                  x={X0 + k * 22 - 5}
                  y={180 - v * 9}
                  width={10}
                  height={v * 9}
                  rx={2}
                  fill={i >= 0 ? col[i] : 'var(--muted)'}
                />
                <text {...tx} x={X0 + k * 22} y={174 - v * 9} textAnchor="middle">
                  {fmt(v, 2)}
                </text>
              </g>
            )
          )
        })}
      </Plot>
    </Lab>
  )
}

export function InterferenceLab() {
  const [a, setA] = useState(4),
    [b, setB] = useState(4),
    [ph, setPh] = useState(0),
    [run, setRun] = useState(false),
    t = useClock(run && motionOk())
  const s = superpose(a, b, ph),
    kind = interferenceKind(ph),
    r = (ph * Math.PI) / 180,
    w = (u: number) => 2 * Math.PI * (3 * u - t * 0.3)
  const L = {
    constructive: ['بنّاء Constructive', 'text-okt'],
    destructive: ['هدّام Destructive', 'text-errt'],
    partial: ['جزئي Partial', 'text-warnt'],
  }[kind]
  return (
    <Lab
      controls={
        <>
          <Slider label="سعة الموجة 1" value={a} min={0} max={5} step={0.5} onChange={setA} />
          <Slider label="سعة الموجة 2" value={b} min={0} max={5} step={0.5} onChange={setB} />
          <Slider label="فرق الطور" value={ph} min={0} max={360} step={5} unit="°" onChange={setPh} />
          <div className="flex flex-wrap gap-2">
            {[0, 90, 180].map(x => (
              <button key={x} className={`btn ${ph === x ? 'btn-on' : ''}`} onClick={() => setPh(x)}>
                <bdi>{x}°</bdi>
              </button>
            ))}
          </div>
          <button className="btn w-full" onClick={() => setRun(!run)}>
            {run ? <Pause size={17} /> : <Play size={17} />}
            {run ? 'إيقاف الحركة' : 'تحريك'}
          </button>
        </>
      }
      foot={
        <>
          <Note>
            {kind === 'constructive'
              ? 'الموجتان متوافقتان في الطور: قمة مع قمة، فتجتمع السعتان.'
              : kind === 'destructive'
                ? a === b
                  ? 'طوران متعاكسان وسعتان متساويتان: إلغاء كامل.'
                  : 'طوران متعاكسان وسعتان مختلفتان: يبقى فرق السعتين فقط، لا إلغاء كامل.'
                : 'فرق الطور بين الحالتين: المحصلة أقل من مجموع السعتين وأكبر من فرقهما.'}
          </Note>
          <Edu>الموجتان بالتردد نفسه. الأجهزة الحقيقية تستقبل مسارات كثيرة تتغير مع الحركة.</Edu>
        </>
      }
    >
      <Plot vb="0 0 770 400" label={`تداخل ${L[0]}`}>
        {[
          [70, 'Wave 1', 'var(--blue)', path(u => a * Math.sin(w(u)), 70, 9)],
          [180, 'Wave 2', 'var(--warn)', path(u => b * Math.sin(w(u) + r), 180, 9)],
          [
            315,
            'Sum',
            kind === 'destructive' ? 'var(--err)' : 'var(--ok)',
            path(u => a * Math.sin(w(u)) + b * Math.sin(w(u) + r), 315, 7.5),
          ],
        ].map(([y, n, c, d]) => (
          <g key={n as string}>
            <line x1={X0} x2={750} y1={y as number} y2={y as number} stroke="var(--line2)" />
            <text {...tx} x={4} y={(y as number) + 4}>
              {n}
            </text>
            <path d={d as string} fill="none" stroke={c as string} strokeWidth={n === 'Sum' ? 3.4 : 2.2} />
          </g>
        ))}
      </Plot>
      <Read
        items={[
          ['نوع التداخل', L[0], L[1]],
          ['سعة المحصلة', fmt(s.amplitude < 1e-9 ? 0 : s.amplitude, 3)],
          ['أقصى سعة ممكنة', fmt(a + b)],
          ['أدنى سعة ممكنة', fmt(Math.abs(a - b))],
        ]}
      />
    </Lab>
  )
}

const RATES: Record<'bg' | 'a', [number, number][]> = {
  bg: [
    [4, 1],
    [6, 2],
    [8, 5.5],
    [10, 18],
    [12, 24],
    [16, 36],
    [20, 48],
    [21, 54],
  ],
  a: [
    [4, 6],
    [6, 9],
    [8, 12],
    [10, 18],
    [12, 24],
    [16, 36],
    [20, 48],
    [21, 54],
  ],
}
export const rateFor = (snr: number, std: 'bg' | 'a' = 'bg') => RATES[std].filter(r => snr >= r[0]).at(-1)?.[1] ?? 0
export { RATES }
const PRE: [string, number, number][] = [
  ['مثال الشريحة 18 (هادئ)', -54, -90],
  ['مثال الشريحة 18 (صاخب)', -54, -65],
  ['بعيد وهادئ', -78, -95],
  ['قوي وصاخب جدًا', -50, -52],
]
export function SnrLab() {
  const [rssi, setR] = useState(-54),
    [n, setN] = useState(-90),
    [sens, setS] = useState(-85),
    [std, setStd] = useState<'bg' | 'a'>('bg')
  const snr = rssi - n,
    margin = rssi - sens,
    rate = rateFor(snr, std),
    y = (d: number) => 20 + ((-d - 20) / 85) * 260,
    ok = margin >= 0 && rate > 0
  const noise = useMemo(
    () => Array.from({ length: 141 }, (_, i) => Math.sin(i * 12.9898) * Math.cos(i * 4.1414) * 5),
    [],
  )
  return (
    <Lab
      controls={
        <>
          <Slider label="RSSI" value={rssi} min={-100} max={-25} unit="dBm" onChange={setR} />
          <Slider label="مستوى الضوضاء" value={n} min={-100} max={-25} unit="dBm" onChange={setN} />
          <Slider label="حساسية المستقبل" value={sens} min={-100} max={-60} unit="dBm" onChange={setS} />
          <Seg
            label="المعيار"
            value={std}
            onChange={setStd}
            items={[
              { id: 'bg', label: '802.11b/g' },
              { id: 'a', label: '802.11a' },
            ]}
          />
          <div className="space-y-2 border-t border-line pt-3">
            <p className="text-sm font-bold">أمثلة جاهزة</p>
            {PRE.map(([l, r, k]) => (
              <button
                key={l}
                className="btn w-full !justify-start"
                onClick={() => {
                  setR(r)
                  setN(k)
                }}
              >
                {l}
              </button>
            ))}
          </div>
        </>
      }
      foot={
        <>
          <Note tone={ok ? 'ok' : 'warn'}>
            {margin < 0
              ? 'الإشارة أضعف من حساسية المستقبل: لا يستطيع فهمها حتى لو كان الوسط هادئًا.'
              : rate === 0
                ? 'الإشارة كافية القوة لكنها قريبة من الضوضاء أو تحتها: قوة جيدة وجودة سيئة.'
                : `الوصلة صالحة. الفرق ${snr} dB يسمح بمعدل حتى ${rate} Mbps وفق جدول الشريحة 3.`}
          </Note>
          <Edu>
            المعدل المتوقع من جدول <bdi>WiFi Concepts</bdi>، شريحة 3. الأجهزة الفعلية تختلف في عتباتها.
          </Edu>
        </>
      }
    >
      <Plot vb="0 0 770 310" label={`RSSI ${rssi} وضوضاء ${n} والفرق ${snr} dB`}>
        {[-20, -40, -60, -80, -100].map(d => (
          <g key={d}>
            <line x1={60} x2={750} y1={y(d)} y2={y(d)} stroke="var(--line)" />
            <text {...tx} x={52} y={y(d) + 4} textAnchor="end">
              {d}
            </text>
          </g>
        ))}
        <text {...tx} x={8} y={14}>
          dBm
        </text>
        <path
          d={`M60 ${y(n)}${noise.map((v, i) => `L${60 + i * 4.93} ${(y(n) + v).toFixed(1)}`).join('')}L750 300L60 300Z`}
          fill="var(--err)"
          fillOpacity={0.22}
          stroke="var(--err)"
          strokeWidth={1.4}
        />
        <line x1={60} x2={750} y1={y(sens)} y2={y(sens)} stroke="var(--warn)" strokeWidth={2} strokeDasharray="7 5" />
        <path
          d={Array.from(
            { length: 691 },
            (_, i) => `${i ? 'L' : 'M'}${60 + i} ${(y(rssi) + 6 * Math.sin(i / 6)).toFixed(1)}`,
          ).join('')}
          fill="none"
          stroke="var(--cyan)"
          strokeWidth={2.6}
        />
        <line x1={640} x2={640} y1={y(rssi)} y2={y(n)} stroke="var(--ok)" strokeWidth={3} />
        <text x={630} y={(y(rssi) + y(n)) / 2 + 6} textAnchor="end" fill="var(--text)" fontSize={17} fontWeight={700}>
          SNR = {String(snr).replace('-', '−')} dB
        </text>
        <text x={70} y={y(rssi) - 12} fill="var(--cyan-t)" fontSize={13} fontWeight={600}>
          RSSI
        </text>
        <text x={250} y={y(sens) - 6} fill="var(--warn-t)" fontSize={13} fontWeight={600}>
          Sensitivity
        </text>
        <text x={70} y={Math.min(296, y(n) + 20)} fill="var(--err-t)" fontSize={13} fontWeight={600}>
          Noise
        </text>
      </Plot>
      <Read
        items={[
          ['SNR', `${fmt(snr)} dB`, snr >= 20 ? 'text-okt' : snr >= 8 ? 'text-warnt' : 'text-errt'],
          ['هامش الحساسية', `${fmt(margin)} dB`, margin >= 0 ? 'text-okt' : 'text-errt'],
          ['المعدل المتوقع', margin >= 0 && rate ? `${rate} Mbps` : '—'],
          ['حالة الوصلة', ok ? 'صالحة' : 'غير صالحة', ok ? 'text-okt' : 'text-errt'],
        ]}
      />
      <Tex block>{`SNR = RSSI - Noise = ${rssi} - (${n}) = ${snr}\\ dB`}</Tex>
    </Lab>
  )
}
