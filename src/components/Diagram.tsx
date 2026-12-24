import type { ReactNode } from 'react'
import { CH5, WIDE } from '../lib/channels'

const V = {
  t: 'var(--text)',
  m: 'var(--muted)',
  l: 'var(--line2)',
  b: 'var(--blue)',
  c: 'var(--cyan)',
  g: 'var(--ok)',
  y: 'var(--warn)',
  r: 'var(--err)',
  k: 'var(--card2)',
}
type A = 'start' | 'middle' | 'end'
const T = ({
  x,
  y,
  children,
  c = V.t,
  s = 13,
  a = 'middle',
  w = 500,
}: {
  x: number
  y: number
  children: ReactNode
  c?: string
  s?: number
  a?: A
  w?: number
}) => (
  <text x={x} y={y} fill={c} fontSize={s} textAnchor={a} fontWeight={w}>
    {children}
  </text>
)
const B = ({
  x,
  y,
  w,
  h = 40,
  label,
  sub,
  c = V.b,
  fill,
}: {
  x: number
  y: number
  w: number
  h?: number
  label?: string
  sub?: string
  c?: string
  fill?: string
}) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={7} fill={fill ?? V.k} stroke={c} strokeWidth={1.6} />
    {label && (
      <T x={x + w / 2} y={y + h / 2 + (sub ? -3 : 5)} w={600}>
        {label}
      </T>
    )}
    {sub && (
      <T x={x + w / 2} y={y + h / 2 + 13} s={11} c={V.m}>
        {sub}
      </T>
    )}
  </g>
)
const Ar = ({
  x1,
  y1,
  x2,
  y2,
  c = V.c,
  d,
  both,
}: {
  x1: number
  y1: number
  x2: number
  y2: number
  c?: string
  d?: boolean
  both?: boolean
}) => {
  const a = Math.atan2(y2 - y1, x2 - x1),
    h = (x: number, y: number, k: number) =>
      `M${x - 9 * Math.cos(k - 0.4)} ${y - 9 * Math.sin(k - 0.4)}L${x} ${y}L${x - 9 * Math.cos(k + 0.4)} ${y - 9 * Math.sin(k + 0.4)}`
  return (
    <g stroke={c} strokeWidth={2} fill="none">
      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeDasharray={d ? '6 5' : undefined} />
      <path d={h(x2, y2, a)} />
      {both && <path d={h(x1, y1, a + Math.PI)} />}
    </g>
  )
}
const sine = (x: number, y: number, w: number, a: number, n: number, ph = 0, a2 = 0, p2 = 0) =>
  Array.from(
    { length: w + 1 },
    (_, i) =>
      `${i ? 'L' : 'M'}${x + i} ${(y - a * Math.sin((2 * Math.PI * n * i) / w + ph) - a2 * Math.sin((2 * Math.PI * n * i) / w + p2)).toFixed(1)}`,
  ).join('')
const W = ({ d, c = V.c, w = 2.2 }: { d: string; c?: string; w?: number }) => (
  <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinejoin="round" />
)
export const AP = ({ x, y, label, c = V.c }: { x: number; y: number; label?: string; c?: string }) => (
  <g>
    <rect x={x - 17} y={y - 9} width={34} height={18} rx={5} fill={V.k} stroke={c} strokeWidth={2} />
    <path
      d={`M${x - 9} ${y - 14}a13 13 0 0 1 18 0M${x - 15} ${y - 20}a21 21 0 0 1 30 0`}
      fill="none"
      stroke={c}
      strokeWidth={2}
    />
    {label && (
      <T x={x} y={y + 25} s={12}>
        {label}
      </T>
    )}
  </g>
)
export const Sta = ({ x, y, label, c = V.b }: { x: number; y: number; label?: string; c?: string }) => (
  <g>
    <rect x={x - 13} y={y - 11} width={26} height={17} rx={2.5} fill={V.k} stroke={c} strokeWidth={2} />
    <line x1={x - 18} y1={y + 9} x2={x + 18} y2={y + 9} stroke={c} strokeWidth={3} strokeLinecap="round" />
    {label && (
      <T x={x} y={y + 26} s={12}>
        {label}
      </T>
    )}
  </g>
)
const Mask = ({
  x,
  y = 160,
  w,
  h = 95,
  c,
  n,
}: {
  x: number
  y?: number
  w: number
  h?: number
  c: string
  n: string
}) => (
  <g>
    <path
      d={`M${x - w / 2} ${y}Q${x - w / 2 + 4} ${y - h} ${x - w / 2 + 22} ${y - h}H${x + w / 2 - 22}Q${x + w / 2 - 4} ${y - h} ${x + w / 2} ${y}Z`}
      fill={c}
      fillOpacity={0.25}
      stroke={c}
      strokeWidth={2}
    />
    <T x={x} y={y - h - 8} w={700}>
      {n}
    </T>
  </g>
)
const axis = (x: number, y: number, w: number, h: number, lx: string, ly: string) => (
  <g>
    <path d={`M${x} ${y - h}V${y}H${x + w}`} stroke={V.l} strokeWidth={1.5} fill="none" />
    <T x={x + w} y={y + 17} a="end" s={12} c={V.m}>
      {lx}
    </T>
    <T x={x + 5} y={y - h + 4} a="start" s={12} c={V.m}>
      {ly}
    </T>
  </g>
)
const strip = (cells: [string, string, number, string?][], y: number, x0 = 10, W0 = 620) => {
  const sum = cells.reduce((a, c) => a + c[2], 0)
  let x = x0
  return cells.map(([l, s, w, c], i) => {
    const ww = (w / sum) * W0
    const e = (
      <g key={i}>
        <rect x={x} y={y} width={ww} height={46} fill={V.k} stroke={c ?? V.b} strokeWidth={1.5} />
        <T x={x + ww / 2} y={y + 20} s={ww < 52 ? 9.5 : 11.5} w={600}>
          {l}
        </T>
        <T x={x + ww / 2} y={y + 37} s={10.5} c={V.m}>
          {s}
        </T>
      </g>
    )
    x += ww
    return e
  })
}
const Life = ({ a, b, h, steps }: { a: string; b: string; h: number; steps: [boolean, string, string?][] }) => (
  <>
    <B x={60} y={8} w={110} h={32} label={a} />
    <B x={470} y={8} w={110} h={32} label={b} c={V.c} />
    <path d={`M115 40V${h}M525 40V${h}`} stroke={V.l} strokeWidth={1.5} strokeDasharray="4 4" />
    {steps.map(([r, t, c], i) => {
      const y = 72 + i * 38
      return (
        <g key={i}>
          <Ar x1={r ? 118 : 522} y1={y} x2={r ? 522 : 118} y2={y} c={c ?? (r ? V.b : V.c)} />
          <T x={320} y={y - 7}>
            {t}
          </T>
        </g>
      )
    })}
  </>
)
const RTS = (seq: [string, number, string][], y: number) => {
  let x = 20
  return seq.map(([l, w, c], i) => {
    const e =
      l === 'SIFS' ? (
        <g key={i}>
          <line x1={x} y1={y + 30} x2={x + w} y2={y + 30} stroke={V.y} strokeWidth={2} />
          <T x={x + w / 2} y={y + 24} s={10} c={V.m}>
            SIFS
          </T>
        </g>
      ) : (
        <g key={i}>
          <rect x={x} y={y} width={w} height={34} rx={4} fill={c} fillOpacity={0.25} stroke={c} strokeWidth={1.6} />
          <T x={x + w / 2} y={y + 22} s={12} w={600}>
            {l}
          </T>
        </g>
      )
    x += w
    return e
  })
}

const D: Record<string, { t: string; h: number; r: () => ReactNode }> = {
  wave: {
    t: 'تردد منخفض وتردد مرتفع بالسعة نفسها على المدة نفسها',
    h: 230,
    r: () => (
      <>
        <T x={10} y={18} a="start" c={V.m}>
          Low frequency
        </T>
        <W d={sine(20, 62, 600, 32, 2)} />
        <Ar x1={95} y1={108} x2={395} y2={108} c={V.y} both />
        <T x={245} y={124} s={12} c={V.y}>
          Period T
        </T>
        <line x1={95} y1={30} x2={95} y2={62} stroke={V.g} strokeWidth={2} />
        <T x={103} y={52} a="start" s={12} c={V.g}>
          Amplitude
        </T>
        <T x={10} y={148} a="start" c={V.m}>
          High frequency
        </T>
        <W d={sine(20, 188, 600, 32, 9)} c={V.b} />
      </>
    ),
  },
  domains: {
    t: 'إشارة مركبة في المجال الزمني، ومكوناتها الثلاثة في المجال الترددي',
    h: 210,
    r: () => (
      <>
        {axis(20, 180, 280, 160, 'time', 'Amplitude')}
        <W
          d={Array.from(
            { length: 270 },
            (_, i) =>
              `${i ? 'L' : 'M'}${22 + i} ${(105 - 34 * Math.sin(i / 30) - 20 * Math.sin(i / 11) - 11 * Math.sin(i / 4.5)).toFixed(1)}`,
          ).join('')}
        />
        <Ar x1={312} y1={100} x2={358} y2={100} c={V.y} />
        <T x={335} y={88} s={12} c={V.y}>
          FFT
        </T>
        {axis(375, 180, 250, 160, 'frequency', 'Amplitude')}
        {[
          [420, 110, V.c],
          [490, 68, V.b],
          [570, 38, V.g],
        ].map(([x, h, c]) => (
          <line
            key={x as number}
            x1={x as number}
            x2={x as number}
            y1={180}
            y2={180 - (h as number)}
            stroke={c as string}
            strokeWidth={7}
          />
        ))}
      </>
    ),
  },
  wavelength: {
    t: 'الطول الموجي: المسافة بين قمتين متجاورتين',
    h: 160,
    r: () => (
      <>
        <W d={sine(20, 90, 600, 42, 3, 0)} />
        <Ar x1={70} y1={34} x2={270} y2={34} c={V.y} both />
        <T x={170} y={24} w={700}>
          λ = v / f
        </T>
        <line x1={70} x2={70} y1={34} y2={50} stroke={V.y} />
        <line x1={270} x2={270} y1={34} y2={50} stroke={V.y} />
        <T x={600} y={152} a="end" s={12} c={V.m}>
          distance
        </T>
      </>
    ),
  },
  interference: {
    t: 'يمين: طوران متعاكسان فتنقص السعة. يسار: طوران متوافقان فتزيد',
    h: 220,
    r: () => (
      <>
        <T x={155} y={18} w={700} c={V.g}>
          In phase
        </T>
        <W d={sine(20, 60, 270, 20, 2)} w={1.6} />
        <W d={sine(20, 60, 270, 26, 2)} c={V.b} w={1.6} />
        <W d={sine(20, 155, 270, 46, 2)} c={V.g} w={3} />
        <T x={155} y={216} s={12} c={V.m}>
          Constructive
        </T>
        <T x={485} y={18} w={700} c={V.r}>
          Out of phase (180°)
        </T>
        <W d={sine(350, 60, 270, 26, 2)} w={1.6} />
        <W d={sine(350, 60, 270, 20, 2, Math.PI)} c={V.b} w={1.6} />
        <W d={sine(350, 155, 270, 6, 2)} c={V.r} w={3} />
        <T x={485} y={216} s={12} c={V.m}>
          Destructive
        </T>
      </>
    ),
  },
  sensitivity: {
    t: 'الإشارة فوق خط الحساسية مفهومة، وتحته غير مفهومة',
    h: 210,
    r: () => (
      <>
        {axis(80, 180, 530, 160, 'time', 'dBm')}
        <path d="M82 112H610" stroke={V.r} strokeWidth={2} strokeDasharray="7 5" />
        <T x={606} y={105} a="end" c={V.r} w={600}>
          Sensitivity −90 dBm
        </T>
        <W
          d={Array.from(
            { length: 520 },
            (_, i) => `${i ? 'L' : 'M'}${84 + i} ${(66 + i * 0.16 + 10 * Math.sin(i / 14)).toFixed(1)}`,
          ).join('')}
        />
        <T x={190} y={48} c={V.g}>
          useful signal
        </T>
        <T x={520} y={172} c={V.m}>
          unintelligible
        </T>
      </>
    ),
  },
  snr: {
    t: 'الجودة هي الفرق بين الإشارة والضوضاء (قيم Principles 18)',
    h: 220,
    r: () => (
      <>
        {[
          [60, -90, 36],
          [360, -65, 11],
        ].map(([x, n, s], i) => {
          const y = (d: number) => 20 + (-d - 40) * 2.7
          return (
            <g key={i}>
              <line x1={x} x2={x + 230} y1={y(-54)} y2={y(-54)} stroke={V.c} strokeWidth={3} />
              <T x={x + 6} y={y(-54) - 8} a="start" w={600}>
                RSSI −54 dBm
              </T>
              <rect x={x} y={y(n)} width={230} height={195 - y(n)} fill={V.r} fillOpacity={0.22} />
              <T x={x + 6} y={y(n) + 17} a="start" c={V.m}>
                Noise −{-n} dBm
              </T>
              <Ar x1={x + 190} y1={y(-54) + 3} x2={x + 190} y2={y(n) - 2} c={V.y} both />
              <T x={x + 180} y={(y(-54) + y(n)) / 2 + 5} a="end" w={700} c={V.y}>
                SNR {s} dB
              </T>
            </g>
          )
        })}
      </>
    ),
  },
  link: {
    t: 'ميزانية الوصلة في مثال Principles 15',
    h: 190,
    r: () => (
      <>
        <B x={8} y={70} w={92} label="TX" sub="20 dBm" />
        <B x={540} y={70} w={92} label="RX" sub="−45 dBm" c={V.g} />
        <Ar x1={100} y1={90} x2={150} y2={90} c={V.l} />
        <T x={125} y={80} s={12} c={V.r}>
          −2 dB
        </T>
        <T x={168} y={60} s={12} c={V.g}>
          +4 dBi
        </T>
        <path d="M155 75l28 15-28 15z" fill={V.b} />
        <path d="M485 75l-28 15 28 15z" fill={V.b} />
        <T x={472} y={60} s={12} c={V.g}>
          +4 dBi
        </T>
        {[0, 1, 2, 3, 4].map(i => (
          <path
            key={i}
            d={`M${205 + i * 50} ${72 + i * 2}q12 ${18 - i * 2} 0 ${36 - i * 4}`}
            fill="none"
            stroke={V.c}
            strokeWidth={3 - i * 0.5}
            opacity={1 - i * 0.17}
          />
        ))}
        <T x={320} y={52} w={700} c={V.r}>
          Path loss −69 dB
        </T>
        <Ar x1={490} y1={90} x2={538} y2={90} c={V.l} />
        <T x={513} y={80} s={12} c={V.r}>
          −2 dB
        </T>
        <T x={320} y={160} w={600}>
          20 − 2 + 4 − 69 + 4 − 2 = −45 dBm
        </T>
      </>
    ),
  },
  obstacles: {
    t: 'سلوك الموجة عند الأجسام',
    h: 270,
    r: () => (
      <>
        {(
          [
            ['Transmission', 'M20 60H190'],
            ['Reflection', 'M20 30L98 66L20 102'],
            ['Refraction', 'M20 36L98 60L118 84L190 100'],
            ['Diffraction', 'M20 40H100Q150 44 160 104'],
            ['Absorption', 'M20 60H112'],
            ['Scattering', 'M20 60H98M98 60L180 30M98 60L190 62M98 60L175 100M98 60L70 20M98 60L66 104'],
          ] as const
        ).map(([n, d], i) => {
          const x = (i % 3) * 213,
            y = Math.floor(i / 3) * 135
          return (
            <g key={n} transform={`translate(${x} ${y})`}>
              <rect
                x={98}
                y={n === 'Diffraction' ? 56 : 22}
                width={22}
                height={n === 'Diffraction' ? 60 : 88}
                fill={V.l}
                opacity={0.55}
                rx={3}
              />
              <path d={d} fill="none" stroke={V.c} strokeWidth={2.6} />
              {n === 'Absorption' && <circle cx={112} cy={60} r={5} fill={V.r} />}
              <T x={106} y={128} w={600}>
                {n}
              </T>
            </g>
          )
        })}
      </>
    ),
  },
  multipath: {
    t: 'مسار مباشر LOS ومسارات منعكسة NLOS',
    h: 220,
    r: () => (
      <>
        <rect x={240} y={10} width={150} height={36} fill={V.l} opacity={0.6} />
        <T x={315} y={33} s={12}>
          Building
        </T>
        <rect x={0} y={200} width={640} height={8} fill={V.l} />
        <AP x={60} y={120} label="TX" />
        <Sta x={580} y={120} label="RX" />
        <Ar x1={90} y1={112} x2={552} y2={112} c={V.g} />
        <T x={320} y={104} c={V.g} w={600}>
          LOS
        </T>
        <Ar x1={310} y1={48} x2={556} y2={102} d />
        <line x1={84} y1={100} x2={310} y2={48} stroke={V.c} strokeWidth={2} strokeDasharray="6 5" />
        <T x={455} y={66} c={V.c}>
          NLOS
        </T>
        <line x1={86} y1={128} x2={320} y2={198} stroke={V.y} strokeWidth={2} strokeDasharray="6 5" />
        <Ar x1={320} y1={198} x2={556} y2={130} c={V.y} d />
        <T x={320} y={180} c={V.y}>
          NLOS (ground)
        </T>
      </>
    ),
  },
  spectrum: {
    t: 'الطيف من التردد الأقل إلى الأعلى (المسافات غير مرسومة بمقياس)',
    h: 150,
    r: () => (
      <>
        {['Radio', 'Microwave', 'Infrared', 'Visible', 'Ultraviolet', 'X-ray', 'Gamma'].map((n, i) => (
          <g key={n}>
            <rect
              x={10 + i * 89}
              y={50}
              width={86}
              height={44}
              rx={5}
              fill={[V.c, V.b, V.r, V.g, '#a78bfa', V.m, V.y][i]}
              fillOpacity={0.28}
              stroke={V.l}
            />
            <T x={53 + i * 89} y={77} s={12} w={600}>
              {n}
            </T>
          </g>
        ))}
        <Ar x1={10} y1={116} x2={630} y2={116} c={V.t} />
        <T x={320} y={137} c={V.m}>
          Frequency ↑ Wavelength ↓
        </T>
        <T x={98} y={36} w={600} c={V.c}>
          Wi-Fi 2.4 / 5 / 6 GHz
        </T>
        <line x1={98} x2={98} y1={40} y2={50} stroke={V.c} strokeWidth={2} />
      </>
    ),
  },
  rings: {
    t: 'المعدل ينخفض مع البعد، وحلقات 2.4 GHz أوسع (رسم مبسط لـ Concepts 3)',
    h: 300,
    r: () => (
      <>
        {[
          [1, 4],
          [5.5, 8],
          [18, 10],
          [36, 16],
          [54, 21],
        ].map(([r, s], i) => (
          <g key={i}>
            <path
              d={`M${180} ${280 - (250 - i * 50)}A${250 - i * 50} ${250 - i * 50} 0 0 1 ${180 + (250 - i * 50)} 280H180Z`}
              fill={V.b}
              fillOpacity={0.13}
              stroke={V.b}
            />
            <T x={176} y={280 - (250 - i * 50) + 20} a="end" s={12}>
              {r} Mbps
            </T>
            <T x={186} y={280 - (250 - i * 50) + 20} a="start" s={11} c={V.m}>
              SNR {s}
            </T>
          </g>
        ))}
        <T x={430} y={60} c={V.b} w={700}>
          802.11b/g (2.4 GHz)
        </T>
        {[6, 12, 24, 54].map((r, i) => (
          <g key={r}>
            <path
              d={`M${480} ${280 - (130 - i * 31)}A${130 - i * 31} ${130 - i * 31} 0 0 1 ${480 + 130 - i * 31} 280H480Z`}
              fill={V.c}
              fillOpacity={0.16}
              stroke={V.c}
            />
            <T x={476} y={280 - (130 - i * 31) + 18} a="end" s={12}>
              {r}
            </T>
          </g>
        ))}
        <T x={545} y={136} c={V.c} w={700}>
          802.11a (5 GHz)
        </T>
      </>
    ),
  },
  bands: {
    t: 'امتداد التغطية في مثال Concepts 36: ‏8 dBm وحائط 3 dB',
    h: 160,
    r: () => (
      <>
        <T x={10} y={42} a="start" w={700} c={V.b}>
          2.4 GHz
        </T>
        <rect x={90} y={22} width={500} height={32} rx={16} fill={V.b} fillOpacity={0.3} stroke={V.b} />
        <T x={340} y={43} w={600}>
          400 Feet
        </T>
        <T x={10} y={100} a="start" w={700} c={V.c}>
          5 GHz
        </T>
        <rect x={90} y={80} width={335} height={32} rx={16} fill={V.c} fillOpacity={0.3} stroke={V.c} />
        <T x={257} y={101} w={600}>
          268 Feet
        </T>
        <T x={320} y={145} c={V.m}>
          5 GHz: shorter range, more channels
        </T>
      </>
    ),
  },
  airtime: {
    t: 'زمن البتات المثالي بحسب المعدل (محسوب بالقانون، دون overhead)',
    h: 250,
    r: () => {
      const R = [1, 2, 5.5, 11, 24, 54],
        X = (i: number) => 90 + i * 100,
        Y = (t: number) => 215 - (t / 8200) * 185
      return (
        <>
          {axis(70, 215, 550, 195, 'Mbps', 'µs')}
          {R.map((r, i) => (
            <T key={r} x={X(i)} y={232} s={12} c={V.m}>
              {r}
            </T>
          ))}
          {[
            [1024, V.c],
            [512, V.b],
            [64, V.y],
          ].map(([b, c]) => (
            <g key={b}>
              <path
                d={R.map((r, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(((b as number) * 8) / r)}`).join('')}
                fill="none"
                stroke={c as string}
                strokeWidth={2.4}
              />
              {R.map((r, i) => (
                <circle key={r} cx={X(i)} cy={Y(((b as number) * 8) / r)} r={3.5} fill={c as string} />
              ))}
            </g>
          ))}
          {[
            [1024, V.c],
            [512, V.b],
            [64, V.y],
          ].map(([b, c], i) => (
            <T key={b} x={600} y={50 + i * 22} a="end" c={c as string} w={600}>
              {b} Byte
            </T>
          ))}
        </>
      )
    },
  },
  aci: {
    t: 'القنوات 3 و6 و9 متراكبة جزئيًا (كما في Concepts 5)',
    h: 195,
    r: () => (
      <>
        <Mask x={200} w={170} c={V.b} n="Ch 3" />
        <Mask x={320} w={170} c={V.y} n="Ch 6" />
        <Mask x={440} w={170} c={V.r} n="Ch 9" />
        <path d="M60 160H600" stroke={V.l} />
        <T x={260} y={182} s={12} c={V.r}>
          overlap
        </T>
        <T x={380} y={182} s={12} c={V.r}>
          overlap
        </T>
      </>
    ),
  },
  cci: {
    t: 'ثلاث نقاط على القناة 6: طيف متطابق وخلية واحدة كبيرة',
    h: 195,
    r: () => (
      <>
        <Mask x={170} w={200} c={V.b} n="Ch 6 × 3 APs" />
        {[0, 1, 2].map(i => (
          <circle key={i} cx={430 + i * 65} cy={95} r={62} fill={V.b} fillOpacity={0.16} stroke={V.b} />
        ))}
        {[0, 1, 2].map(i => (
          <AP key={i} x={430 + i * 65} y={98} label="6" />
        ))}
        <path d="M50 160H290" stroke={V.l} />
        <T x={495} y={182} c={V.m}>
          one big cell
        </T>
      </>
    ),
  },
  reuse: {
    t: 'نمط إعادة استخدام 1 و6 و11 دون تجاور قناتين متماثلتين',
    h: 270,
    r: () => (
      <>
        {[
          [1, 6, 11],
          [11, 1, 6],
          [1, 6, 11],
        ].flatMap((row, j) =>
          row.map((c, i) => {
            const col = c === 1 ? V.b : c === 6 ? V.g : V.y
            const x = 210 + i * 105 + (j % 2 ? 52 : 0),
              y = 58 + j * 76
            return (
              <g key={`${i}${j}`}>
                <circle cx={x} cy={y} r={56} fill={col} fillOpacity={0.22} stroke={col} strokeWidth={1.6} />
                <T x={x} y={y + 7} s={20} w={700}>
                  {c}
                </T>
              </g>
            )
          }),
        )}
      </>
    ),
  },
  unii: {
    t: 'قنوات 5 GHz: البرتقالي يحتاج إلى DFS (بيانات Concepts 12)',
    h: 180,
    r: () => {
      const X = (f: number) => 14 + ((f - 5165) / 675) * 612
      return (
        <>
          {CH5.map(c => (
            <g key={c.n}>
              <rect
                x={X(c.f - 9)}
                y={30}
                width={X(c.f + 9) - X(c.f - 9)}
                height={30}
                fill={c.dfs ? V.y : V.g}
                fillOpacity={c.tdwr ? 0.6 : 0.28}
                stroke={c.dfs ? V.y : V.g}
              />
              <T x={X(c.f)} y={49} s={8.5}>
                {c.n}
              </T>
            </g>
          ))}
          {[40, 80, 160].map((w, k) =>
            Object.entries(WIDE[w] ?? {}).map(([n, m]) => {
              const f = m.map(q => CH5.find(c => c.n === q)!.f)
              return (
                <g key={w + n}>
                  <rect
                    x={X(Math.min(...f) - 9)}
                    y={68 + k * 26}
                    width={X(Math.max(...f) + 9) - X(Math.min(...f) - 9)}
                    height={20}
                    rx={3}
                    fill={V.b}
                    fillOpacity={0.22}
                    stroke={V.b}
                  />
                  <T x={(X(Math.min(...f)) + X(Math.max(...f))) / 2} y={82 + k * 26} s={10}>
                    {n}
                  </T>
                </g>
              )
            }),
          )}
          {(
            [
              ['UNII-1', 5210],
              ['UNII-2a', 5290],
              ['UNII-2c', 5610],
              ['UNII-3', 5785],
            ] as const
          ).map(([n, f]) => (
            <T key={n} x={X(f)} y={20} s={12} w={700}>
              {n}
            </T>
          ))}
          <T x={320} y={168} s={12} c={V.m}>
            rows: 20 / 40 / 80 / 160 MHz
          </T>
        </>
      )
    },
  },
  dfs: {
    t: 'دورة عمل DFS',
    h: 190,
    r: () => (
      <>
        <B x={8} y={30} w={130} h={48} label="Listen" sub="60 seconds" />
        <Ar x1={138} y1={54} x2={190} y2={54} />
        <T x={164} y={44} s={11} c={V.g}>
          clear
        </T>
        <B x={192} y={30} w={130} h={48} label="Use channel" sub="keep monitoring" c={V.g} />
        <Ar x1={322} y1={54} x2={384} y2={54} c={V.r} />
        <T x={353} y={44} s={11} c={V.r}>
          radar
        </T>
        <B x={386} y={30} w={118} h={48} label="Leave" sub="immediately" c={V.r} />
        <Ar x1={504} y1={54} x2={530} y2={54} />
        <B x={532} y={30} w={100} h={48} label="Wait" sub="30 minutes" c={V.y} />
        <path d="M582 78V140H73V82" fill="none" stroke={V.l} strokeWidth={2} strokeDasharray="5 5" />
        <Ar x1={73} y1={100} x2={73} y2={80} c={V.l} />
        <T x={320} y={132} s={12} c={V.m}>
          check again before reuse
        </T>
      </>
    ),
  },
  scopes: {
    t: 'النطاقات من الأصغر إلى الأكبر',
    h: 250,
    r: () => (
      <>
        {(
          [
            ['WWAN', 300, 118, V.y],
            ['WMAN', 225, 88, V.g],
            ['WLAN', 150, 58, V.b],
            ['WPAN', 75, 29, V.c],
          ] as const
        ).map(([n, rx, ry, c]) => (
          <g key={n}>
            <ellipse
              cx={320}
              cy={245 - ry - 4}
              rx={rx}
              ry={ry}
              fill={c}
              fillOpacity={0.16}
              stroke={c}
              strokeWidth={1.8}
            />
            <T x={320} y={245 - ry * 2 + 14} w={700}>
              {n}
            </T>
          </g>
        ))}
      </>
    ),
  },
  csma: {
    t: 'مخطط CSMA/CA (أُعيد رسمه عن Frames 18)',
    h: 420,
    r: () => (
      <>
        <B x={250} y={6} w={140} h={32} label="Assemble frame" />
        <Ar x1={320} y1={38} x2={320} y2={62} />
        <path d="M320 64L430 104L320 144L210 104Z" fill={V.k} stroke={V.y} strokeWidth={1.8} />
        <T x={320} y={109} w={600}>
          Channel idle?
        </T>
        <Ar x1={210} y1={104} x2={152} y2={104} c={V.r} />
        <T x={184} y={95} s={12} c={V.r}>
          No
        </T>
        <B x={12} y={84} w={138} label="Random backoff" c={V.r} />
        <path d="M81 84V22H238" fill="none" stroke={V.l} strokeWidth={2} />
        <Ar x1={225} y1={50} x2={318} y2={50} c={V.l} />
        <path d="M81 50H230" stroke={V.l} strokeWidth={2} />
        <Ar x1={320} y1={144} x2={320} y2={174} c={V.g} />
        <T x={332} y={163} a="start" s={12} c={V.g}>
          Yes
        </T>
        <B x={250} y={176} w={140} h={34} label="Transmit RTS" sub="" />
        <Ar x1={320} y1={210} x2={320} y2={236} />
        <path d="M320 238L425 274L320 310L215 274Z" fill={V.k} stroke={V.y} strokeWidth={1.8} />
        <T x={320} y={279} w={600}>
          CTS received?
        </T>
        <path d="M215 274H81V126" fill="none" stroke={V.r} strokeWidth={2} />
        <T x={198} y={266} s={12} c={V.r}>
          No
        </T>
        <Ar x1={320} y1={310} x2={320} y2={344} c={V.g} />
        <T x={332} y={332} a="start" s={12} c={V.g}>
          Yes
        </T>
        <B x={235} y={346} w={170} h={36} label="Transmit data" c={V.g} />
        <path d="M430 104H540V364H410" fill="none" stroke={V.c} strokeWidth={2} strokeDasharray="6 5" />
        <T x={550} y={236} a="start" s={12} c={V.c}>
          without
        </T>
        <T x={550} y={252} a="start" s={12} c={V.c}>
          RTS/CTS
        </T>
      </>
    ),
  },
  bss: {
    t: 'Infrastructure BSS: البيانات تمر عبر AP',
    h: 220,
    r: () => (
      <>
        <ellipse cx={320} cy={112} rx={270} ry={100} fill={V.b} fillOpacity={0.08} stroke={V.b} strokeDasharray="6 5" />
        <AP x={320} y={62} label="AP (BSSID)" />
        <Sta x={140} y={140} label="STA-A" />
        <Sta x={500} y={140} label="STA-B" />
        <Ar x1={165} y1={126} x2={292} y2={74} />
        <Ar x1={348} y1={74} x2={475} y2={126} />
        <line x1={170} x2={470} y1={150} y2={150} stroke={V.r} strokeWidth={2} strokeDasharray="6 5" />
        <T x={320} y={156} s={18} c={V.r} w={700}>
          ✕
        </T>
        <T x={320} y={196} c={V.m}>
          BSS, SSID = MyNetwork
        </T>
      </>
    ),
  },
  ds: {
    t: 'BSS متصلة بنظام التوزيع السلكي',
    h: 170,
    r: () => (
      <>
        <Sta x={50} y={90} label="STA" />
        <path d="M80 82q18-14 36 0t36 0" fill="none" stroke={V.c} strokeWidth={2} strokeDasharray="4 4" />
        <AP x={190} y={92} label="AP" />
        <line x1={210} y1={92} x2={300} y2={92} stroke={V.g} strokeWidth={3} />
        <T x={255} y={82} s={12} c={V.g}>
          VLAN 10
        </T>
        <B x={300} y={72} w={110} label="Switch" c={V.g} />
        <line x1={410} y1={92} x2={490} y2={92} stroke={V.g} strokeWidth={3} />
        <B x={490} y={66} w={135} h={52} label="LAN / Internet" c={V.m} />
        <path d="M215 140H625" stroke={V.g} strokeWidth={2} />
        <T x={420} y={160} c={V.g} w={600}>
          Distribution System (wired Ethernet)
        </T>
      </>
    ),
  },
  ess: {
    t: 'ESS: ‏BSSID يتغير والاسم ثابت (قيم Concepts 22)',
    h: 270,
    r: () => (
      <>
        <B x={262} y={6} w={116} h={34} label="Switch (DS)" c={V.g} />
        <path d="M262 24H180V84M378 24H460V84" fill="none" stroke={V.g} strokeWidth={2.5} />
        <circle cx={200} cy={150} r={112} fill={V.b} fillOpacity={0.12} stroke={V.b} />
        <circle cx={440} cy={150} r={112} fill={V.c} fillOpacity={0.12} stroke={V.c} />
        <AP x={180} y={106} />
        <AP x={460} y={106} />
        <T x={180} y={140} w={600}>
          ESSID: employee
        </T>
        <T x={180} y={158} s={11.5} c={V.m}>
          0025.9e45.24a0
        </T>
        <T x={460} y={140} w={600}>
          ESSID: employee
        </T>
        <T x={460} y={158} s={11.5} c={V.m}>
          0025.9e45.5619
        </T>
        <Sta x={190} y={208} />
        <Ar x1={222} y1={210} x2={418} y2={210} c={V.y} />
        <T x={320} y={200} c={V.y} w={700}>
          Roam
        </T>
        <Sta x={450} y={208} />
      </>
    ),
  },
  ibss: {
    t: 'IBSS: اتصال مباشر دون نقطة وصول',
    h: 150,
    r: () => (
      <>
        <ellipse cx={320} cy={75} rx={290} ry={66} fill={V.g} fillOpacity={0.07} stroke={V.g} strokeDasharray="6 5" />
        <Sta x={150} y={74} label="STA-A" />
        <Sta x={490} y={74} label="STA-B" />
        <Ar x1={180} y1={70} x2={460} y2={70} both />
        <T x={320} y={58}>
          direct
        </T>
        <T x={320} y={104} s={12} c={V.m}>
          one device advertises the SSID
        </T>
      </>
    ),
  },
  modes: {
    t: 'Client ينفذ NAT بين شبكتين؛ Client Bridged يبقي شبكة واحدة',
    h: 240,
    r: () => (
      <>
        {[
          ['Client', 'NAT / routing', '192.168.2.0/24', V.y],
          ['Client Bridged', 'bridge (WAN unused)', '192.168.1.0/24', V.g],
        ].map(([n, s, net, c], i) => {
          const y = 22 + i * 115
          return (
            <g key={n}>
              <T x={12} y={y} a="start" w={700} c={c}>
                {n}
              </T>
              <AP x={70} y={y + 42} label="remote AP" />
              <path
                d={`M95 ${y + 40}q22-14 44 0t44 0`}
                fill="none"
                stroke={V.c}
                strokeWidth={2}
                strokeDasharray="4 4"
              />
              <B x={190} y={y + 18} w={170} h={46} label="Router" sub={s} c={c} />
              <line x1={360} y1={y + 41} x2={440} y2={y + 41} stroke={V.g} strokeWidth={3} />
              <T x={400} y={y + 33} s={11} c={V.m}>
                LAN
              </T>
              <Sta x={470} y={y + 40} />
              <T x={500} y={y + 45} a="start" s={12}>
                {net}
              </T>
              <T x={70} y={y + 86} s={11} c={V.m}>
                192.168.1.0/24
              </T>
            </g>
          )
        })}
      </>
    ),
  },
  repeater: {
    t: 'كل إطار يُرسل مرتين على القناة نفسها',
    h: 160,
    r: () => (
      <>
        <Sta x={60} y={76} label="STA" />
        <AP x={320} y={78} label="Repeater" c={V.y} />
        <AP x={580} y={78} label="AP" />
        <Ar x1={90} y1={72} x2={290} y2={72} />
        <Ar x1={350} y1={72} x2={550} y2={72} c={V.y} />
        <T x={190} y={60}>
          1st transmission
        </T>
        <T x={450} y={60}>
          2nd transmission
        </T>
        <T x={320} y={148} c={V.m}>
          same channel → airtime × 2
        </T>
      </>
    ),
  },
  wds: {
    t: 'WDS للربط فقط، وWDS+AP للربط وخدمة العملاء، وPtMP',
    h: 290,
    r: () => (
      <>
        <T x={12} y={20} a="start" w={700}>
          WDS (PtP bridge)
        </T>
        <B x={12} y={36} w={78} h={34} label="LAN A" c={V.m} />
        <AP x={190} y={56} />
        <AP x={450} y={56} />
        <B x={550} y={36} w={78} h={34} label="LAN B" c={V.m} />
        <path d="M90 54H170M470 54H550" stroke={V.g} strokeWidth={3} />
        <Ar x1={215} y1={54} x2={425} y2={54} both />
        <T x={12} y={110} a="start" w={700} c={V.y}>
          WDS+AP
        </T>
        <AP x={190} y={142} c={V.y} />
        <AP x={450} y={142} c={V.y} />
        <Ar x1={215} y1={140} x2={425} y2={140} both c={V.y} />
        <Sta x={80} y={142} />
        <Sta x={560} y={142} />
        <Ar x1={104} y1={140} x2={164} y2={140} both c={V.b} />
        <Ar x1={476} y1={140} x2={536} y2={140} both c={V.b} />
        <T x={12} y={196} a="start" w={700}>
          PtMP
        </T>
        <AP x={320} y={214} label="Central" />
        {[
          [120, 262],
          [230, 274],
          [420, 274],
          [530, 262],
        ].map(([x, y]) => (
          <g key={x}>
            <line
              x1={320 + (x - 320) * 0.18}
              y1={226}
              x2={x}
              y2={y - 14}
              stroke={V.c}
              strokeWidth={2}
              strokeDasharray="5 4"
            />
            <circle cx={x} cy={y} r={9} fill={V.b} />
          </g>
        ))}
      </>
    ),
  },
  mesh: {
    t: 'مسارات متعددة ونقطة واحدة سلكية',
    h: 250,
    r: () => {
      const P = [
        [90, 60],
        [260, 40],
        [430, 60],
        [150, 170],
        [330, 160],
        [500, 170],
      ]
      return (
        <>
          {[
            [0, 1],
            [1, 2],
            [0, 3],
            [1, 4],
            [2, 5],
            [3, 4],
            [4, 5],
            [1, 3],
            [2, 4],
          ].map(([a, b]) => (
            <line
              key={`${a}${b}`}
              x1={P[a][0]}
              y1={P[a][1]}
              x2={P[b][0]}
              y2={P[b][1]}
              stroke={V.c}
              strokeWidth={2}
              strokeDasharray="6 5"
            />
          ))}
          {P.map(([x, y], i) => (
            <AP key={i} x={x} y={y} label={`AP${i + 1}`} c={i === 5 ? V.g : V.c} />
          ))}
          <path d="M520 170H570" stroke={V.g} strokeWidth={3} />
          <B x={570} y={152} w={62} h={34} label="LAN" c={V.g} />
          <T x={320} y={236} c={V.m}>
            dashed = wireless backhaul
          </T>
        </>
      )
    },
  },
  mpdu: {
    t: 'بنية MPDU وأطوال الحقول بالبايت (أُعيد رسمها عن Frames 4)',
    h: 170,
    r: () => (
      <>
        {strip(
          [
            ['Frame Ctrl', '2', 1.2, V.g],
            ['Duration', '2', 1.1, V.g],
            ['Addr 1', '6', 1, V.y],
            ['Addr 2', '6', 1, V.y],
            ['Addr 3', '6', 1, V.y],
            ['Seq', '2', 0.8, V.y],
            ['Addr 4', '0/6', 1, V.m],
            ['QoS', '0/2', 0.8, V.y],
            ['HT', '0/4', 0.8, V.m],
            ['Body', 'variable', 1.6, V.c],
            ['FCS', '4', 0.8, V.g],
          ],
          60,
        )}
        <path d="M10 50V42H505V50M508 50V42H584V50M588 50V42H630V50" fill="none" stroke={V.l} strokeWidth={1.5} />
        <T x={255} y={34} w={600}>
          MAC Header
        </T>
        <T x={546} y={34} w={600} c={V.c}>
          MSDU inside
        </T>
        <T x={616} y={34} s={12}>
          Trailer
        </T>
        <T x={320} y={146} s={12} c={V.m}>
          green: every frame, orange: by type/subtype, gray: optional by flags
        </T>
      </>
    ),
  },
  framecontrol: {
    t: 'حقل Frame Control ‏(16 بت)',
    h: 110,
    r: () => (
      <>
        {strip(
          [
            ['Version', '2', 2],
            ['Type', '2', 2, V.y],
            ['Subtype', '4', 3, V.y],
            ['To DS', '1', 1.3, V.c],
            ['From DS', '1', 1.45, V.c],
            ['More Frag', '1', 1.6],
            ['Retry', '1', 1.2, V.r],
            ['Pwr', '1', 1],
            ['More Data', '1', 1.6],
            ['Prot.', '1', 1.2, V.g],
            ['+HTC', '1', 1.3],
          ],
          24,
        )}
        <T x={320} y={98} s={12} c={V.m}>
          number of bits under each field: 2 + 2 + 4 + 8×1 = 16
        </T>
      </>
    ),
  },
  fcs: {
    t: 'مسار التحقق من الإطار',
    h: 180,
    r: () => (
      <>
        <B x={8} y={62} w={120} label="Header + Body" />
        <Ar x1={128} y1={82} x2={170} y2={82} />
        <B x={172} y={62} w={96} label="CRC32" c={V.y} />
        <Ar x1={268} y1={82} x2={310} y2={82} />
        <B x={312} y={62} w={110} label="= FCS ?" c={V.y} />
        <Ar x1={422} y1={74} x2={478} y2={42} c={V.g} />
        <B x={480} y={20} w={150} label="Accept → ACK" c={V.g} />
        <Ar x1={422} y1={92} x2={478} y2={126} c={V.r} />
        <B x={480} y={106} w={150} label="Discard, no ACK" c={V.r} />
        <path d="M555 146V166H68V104" fill="none" stroke={V.l} strokeWidth={2} strokeDasharray="5 5" />
        <T x={300} y={160} s={12} c={V.m}>
          sender retransmits (Retry = 1)
        </T>
      </>
    ),
  },
  scan: {
    t: 'Passive ينتظر Beacon، وActive يرسل Probe Request',
    h: 200,
    r: () => (
      <Life
        a="STA"
        b="AP"
        h={195}
        steps={[
          [false, 'Beacon (passive: STA only listens)', V.g],
          [true, 'Probe Request (active)'],
          [false, 'Probe Response'],
        ]}
      />
    ),
  },
  beacon: {
    t: 'مكونات جسم Beacon الأساسية',
    h: 140,
    r: () => (
      <>
        {strip(
          [
            ['Timestamp', '8 B', 1.5, V.g],
            ['Interval', '2 B', 1.1, V.g],
            ['Capability', '2 B', 1.2, V.g],
            ['SSID', 'var', 1.1, V.c],
            ['Rates', 'var', 1.1, V.c],
            ['DS / TIM', 'opt', 1.1, V.m],
            ['RSN', 'opt', 0.9, V.y],
            ['HT / VHT', 'opt', 1.1, V.m],
            ['Vendor', 'opt', 1, V.m],
          ],
          46,
        )}
        <T x={125} y={36} c={V.g} w={600}>
          Fixed (12 bytes)
        </T>
        <T x={430} y={36} c={V.c} w={600}>
          Tagged: number, length, value
        </T>
        <T x={320} y={122} c={V.m}>
          100 TU × 1024 µs = 102.4 ms
        </T>
      </>
    ),
  },
  capability: {
    t: 'بتات 0x1431 من Frames 12 (البت 0 في اليمين)',
    h: 120,
    r: () => (
      <>
        {'0001010000110001'.split('').map((b, i) => (
          <g key={i}>
            <rect
              x={10 + i * 38.7}
              y={26}
              width={36}
              height={32}
              rx={4}
              fill={b === '1' ? V.g : V.k}
              fillOpacity={b === '1' ? 0.3 : 1}
              stroke={b === '1' ? V.g : V.l}
            />
            <T x={28 + i * 38.7} y={47} w={700}>
              {b}
            </T>
            <T x={28 + i * 38.7} y={18} s={10} c={V.m}>
              {15 - i}
            </T>
          </g>
        ))}
        {(
          [
            [0, 'ESS', 0],
            [4, 'Privacy', 1],
            [5, 'Short preamble', 0],
            [10, 'Short slot', 0],
            [12, 'Radio meas.', 1],
          ] as const
        ).map(([b, n, r]) => (
          <T key={b} x={28 + (15 - b) * 38.7} y={76 + r * 18} s={11} c={V.g}>
            {n}
          </T>
        ))}
      </>
    ),
  },
  auth: {
    t: 'المصادقة ثم الارتباط ثم البيانات',
    h: 235,
    r: () => (
      <Life
        a="STA"
        b="AP"
        h={230}
        steps={[
          [true, 'Authentication (SEQ 1)'],
          [false, 'Authentication (SEQ 2, Successful)'],
          [true, 'Association Request'],
          [false, 'Association Response (AID)'],
          [true, 'Data', V.g],
        ]}
      />
    ),
  },
  rts: {
    t: 'تبادل RTS/CTS وحجز NAV (أُعيد رسمه عن Frames 21)',
    h: 210,
    r: () => (
      <>
        {RTS(
          [
            ['RTS', 70, V.b],
            ['SIFS', 38, V.y],
            ['CTS', 65, V.c],
            ['SIFS', 38, V.y],
            ['DATA', 250, V.g],
            ['SIFS', 38, V.y],
            ['ACK', 65, V.c],
          ],
          20,
        )}
        <rect x={90} y={86} width={494} height={30} rx={4} fill={V.y} fillOpacity={0.25} stroke={V.y} />
        <T x={337} y={106} w={600}>
          NAV from RTS = CTS + 3×SIFS + DATA + ACK
        </T>
        <rect x={193} y={130} width={391} height={30} rx={4} fill={V.r} fillOpacity={0.2} stroke={V.r} />
        <T x={388} y={150} w={600}>
          NAV from CTS = RTS − CTS − SIFS
        </T>
        <T x={320} y={192} s={12} c={V.m}>
          other stations stay silent until NAV = 0
        </T>
      </>
    ),
  },
  fragment: {
    t: 'كل جزء يحجز الوسط حتى ACK الجزء التالي',
    h: 190,
    r: () => (
      <>
        {RTS(
          [
            ['Fragment 0', 135, V.g],
            ['SIFS', 36, V.y],
            ['ACK 0', 62, V.c],
            ['SIFS', 36, V.y],
            ['Fragment 1', 135, V.g],
            ['SIFS', 36, V.y],
            ['ACK 1', 62, V.c],
          ],
          20,
        )}
        <rect x={155} y={86} width={367} height={28} rx={4} fill={V.y} fillOpacity={0.25} stroke={V.y} />
        <T x={338} y={105}>
          NAV (Fragment 0) → end of ACK 1
        </T>
        <rect x={253} y={126} width={269} height={28} rx={4} fill={V.r} fillOpacity={0.2} stroke={V.r} />
        <T x={388} y={145}>
          NAV (ACK 0)
        </T>
        <T x={320} y={180} s={12} c={V.m}>
          ACK 0 duration = Fragment 0 duration − ACK − SIFS
        </T>
      </>
    ),
  },
}
export const DIAGRAM_IDS = Object.keys(D)
export default function Diagram({ id }: { id: string }) {
  const d = D[id]
  if (!d) return null
  return (
    <figure
      dir="ltr"
      className="overflow-x-auto rounded-xl border border-line bg-bg2 p-3"
      tabIndex={0}
      aria-label={d.t}
    >
      <svg
        direction="ltr"
        viewBox={`0 0 640 ${d.h}`}
        role="img"
        aria-label={d.t}
        className="mx-auto block w-full min-w-[520px] max-w-[760px]"
      >
        {d.r()}
      </svg>
      <figcaption dir="rtl" className="mt-2 text-center text-sm text-muted">
        {d.t}. رسم توضيحي من إعداد المنصة، وليس الشريحة الأصلية.
      </figcaption>
    </figure>
  )
}
