import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AP, Sta } from '../components/Diagram'
import Diagram from '../components/Diagram'
import { Note, Seg, Slider, Table } from '../components/ui'
import { C_AIR, fmt, fspl, superpose } from '../lib/calc'
import { RATES } from './Waves'
import { Edu, Lab, Plot, Read, tx } from './kit'

const FR = [
  { id: '2.4', label: '2.4 GHz' },
  { id: '5', label: '5 GHz' },
  { id: '6', label: '6 GHz' },
] as const
type Band = (typeof FR)[number]['id']
const hz: Record<Band, number> = { '2.4': 2.437e9, '5': 5.5e9, '6': 6.2e9 }

function PathLoss() {
  const [d, setD] = useState(20),
    [b, setB] = useState<Band>('2.4'),
    [walls, setW] = useState(0),
    [loss, setL] = useState(3),
    [ptx, setP] = useState(15)
  const pl = fspl(d, hz[b]),
    rx = ptx - pl - walls * loss,
    Y = (v: number) => 30 + ((-v - 10) / 90) * 200,
    X = (m: number) => 55 + (m / 100) * 690
  const curve = (f: number, w: number) =>
    Array.from(
      { length: 100 },
      (_, i) => `${i ? 'L' : 'M'}${X(i + 1)} ${Y(Math.max(-100, ptx - fspl(i + 1, f) - w))}`,
    ).join('')
  return (
    <Lab
      controls={
        <>
          <Seg label="النطاق" value={b} onChange={setB} items={[...FR]} />
          <Slider label="المسافة" value={d} min={1} max={100} unit="m" onChange={setD} />
          <Slider label="قدرة الإرسال" value={ptx} min={0} max={20} unit="dBm" onChange={setP} />
          <Slider label="عدد الحوائط" value={walls} min={0} max={6} onChange={setW} />
          <Slider label="فقد الحائط (افتراض)" value={loss} min={1} max={15} unit="dB" onChange={setL} />
        </>
      }
      foot={
        <>
          <Note>
            الفقد الأعلى في الأمتار الأولى، ثم يبطؤ المنحنى. مضاعفة المسافة تضيف <bdi>6 dB</bdi> في الفضاء الحر، والتردد
            الأعلى يفقد أكثر عند ثبات كسب الهوائيات.
          </Note>
          <Edu>
            النموذج المستخدم <bdi>FSPL</bdi> إضافة توضيحية غير مذكورة في المحاضرة. فقد الحائط <bdi>3 dB</bdi> هو قيمة
            المثال في <bdi>WiFi Concepts</bdi>، شريحة 36.
          </Edu>
        </>
      }
    >
      <Plot vb="0 0 770 270" label={`الإشارة عند ${d} متر هي ${fmt(rx, 3)} dBm`}>
        {[-20, -40, -60, -80, -100].map(v => (
          <g key={v}>
            <line x1={55} x2={745} y1={Y(v)} y2={Y(v)} stroke="var(--line)" />
            <text {...tx} x={48} y={Y(v) + 4} textAnchor="end">
              {v}
            </text>
          </g>
        ))}
        {[0, 25, 50, 75, 100].map(m => (
          <text key={m} {...tx} x={X(m)} y={250} textAnchor="middle">
            {m}
          </text>
        ))}
        <text {...tx} x={745} y={266} textAnchor="end">
          Distance (m)
        </text>
        <text {...tx} x={8} y={18}>
          dBm
        </text>
        {FR.map(f => (
          <path
            key={f.id}
            d={curve(hz[f.id], walls * loss)}
            fill="none"
            stroke={f.id === b ? 'var(--cyan)' : 'var(--line2)'}
            strokeWidth={f.id === b ? 3 : 1.6}
          />
        ))}
        <line x1={X(d)} x2={X(d)} y1={30} y2={232} stroke="var(--warn)" strokeDasharray="5 5" />
        <circle cx={X(d)} cy={Y(Math.max(-100, rx))} r={6} fill="var(--warn)" />
      </Plot>
      <Read
        items={[
          ['فقد المسار', `${fmt(pl, 3)} dB`],
          ['فقد الحوائط', `${walls * loss} dB`],
          ['RSSI المقدّر', `${fmt(rx, 3)} dBm`, 'text-cyant'],
          ['الطول الموجي', `${fmt((C_AIR / hz[b]) * 100, 3)} cm`],
        ]}
      />
    </Lab>
  )
}

function Multipath() {
  const [d, setD] = useState(12),
    [h, setH] = useState(2.5),
    [refl, setR] = useState(70),
    [flip, setF] = useState(true),
    [los, setLos] = useState(true),
    [b, setB] = useState<Band>('2.4')
  const lam = C_AIR / hz[b],
    r2 = 2 * Math.hypot(d / 2, h),
    diff = r2 - d,
    delay = (diff / C_AIR) * 1e9
  const phase = ((((diff / lam) * 360) % 360) + (flip ? 180 : 0)) % 360
  const a1 = los ? 1 : 0,
    a2 = (refl / 100) * (d / r2),
    s = superpose(a1, a2, phase),
    change = 20 * Math.log10(Math.max(1e-3, s.amplitude))
  const mx = 385,
    my = 200 - h * 40
  return (
    <Lab
      controls={
        <>
          <Seg label="النطاق" value={b} onChange={setB} items={[...FR]} />
          <Slider label="المسافة المباشرة" value={d} min={4} max={40} step={0.25} unit="m" onChange={setD} />
          <Slider label="بُعد العاكس عن المسار" value={h} min={0.5} max={4} step={0.01} unit="m" onChange={setH} />
          <Slider label="معامل الانعكاس" value={refl} min={0} max={100} step={5} unit="%" onChange={setR} />
          <label className="flex gap-2 text-sm">
            <input type="checkbox" checked={flip} onChange={e => setF(e.target.checked)} />
            انقلاب الطور 180° عند الانعكاس
          </label>
          <label className="flex gap-2 text-sm">
            <input type="checkbox" checked={los} onChange={e => setLos(e.target.checked)} />
            المسار المباشر <bdi>LOS</bdi> مفتوح
          </label>
        </>
      }
      foot={
        <>
          <Note tone={!los ? 'info' : change < -3 ? 'warn' : 'ok'}>
            {!los
              ? a2
                ? 'المسار المباشر محجوب، والإشارة تصل بالانعكاس فقط (NLOS): الاتصال ممكن لكنه أضعف.'
                : 'لا مسار مباشر ولا انعكاس: لا إشارة.'
              : change < -3
                ? 'المساران شبه متعاكسين في الطور: تلاشٍ هدّام في هذه النقطة. حرّك العاكس سنتيمترات وستتغير النتيجة.'
                : change > 1
                  ? 'المساران متقاربان في الطور: تعزيز بنّاء.'
                  : 'تأثير متوسط بين التعزيز والإضعاف.'}
          </Note>
          <Edu>
            نموذج شعاعين فقط. تقنيات <bdi>MIMO</bdi> الحديثة تستفيد من تعدد المسارات بدل أن تتضرر منه دائمًا.
          </Edu>
        </>
      }
    >
      <Plot vb="0 0 770 270" label="مسار مباشر ومسار منعكس">
        <rect x={40} y={my - 12} width={690} height={10} fill="var(--line2)" />
        <text {...tx} x={730} y={my - 18} textAnchor="end">
          Reflector
        </text>
        <line
          x1={100}
          y1={192}
          x2={670}
          y2={192}
          stroke={los ? 'var(--ok)' : 'var(--err)'}
          strokeWidth={2.5}
          strokeDasharray={los ? undefined : '3 9'}
        />
        {!los && <rect x={376} y={160} width={18} height={70} fill="var(--err)" opacity={0.6} />}
        <path
          d={`M100 190L${mx} ${my}L670 190`}
          fill="none"
          stroke="var(--cyan)"
          strokeWidth={2.5}
          strokeDasharray="7 5"
          opacity={0.25 + refl / 135}
        />
        <AP x={80} y={200} label="TX" />
        <Sta x={692} y={200} label="RX" />
        <text {...tx} x={385} y={252} textAnchor="middle">
          LOS {fmt(d)} m, NLOS {fmt(r2, 4)} m
        </text>
      </Plot>
      <Read
        items={[
          ['فرق المسار', `${fmt(diff * 100, 3)} cm`],
          ['تأخر الوصول', `${fmt(delay, 3)} ns`],
          ['فرق الطور', `${fmt(phase, 3)}°`],
          ['التغير عن المباشر', `${fmt(change, 2)} dB`, change < -3 ? 'text-errt' : change > 1 ? 'text-okt' : ''],
        ]}
      />
    </Lab>
  )
}

const PH: [string, string, string, string][] = [
  ['Transmission', 'مرور عبر الجسم مع بعض الفقد', 'حائط جبسي أو باب خشبي', 'تضعف الإشارة وتكمل'],
  ['Reflection', 'ارتداد عن سطح أملس أكبر من الطول الموجي', 'معدن، زجاج معالج', 'تكوّن مسارات إضافية'],
  ['Refraction', 'انحناء عند الانتقال بين وسطين', 'طبقات هواء أو زجاج', 'يتغير الاتجاه قليلًا'],
  ['Diffraction', 'التفاف حول الحواف', 'زاوية مبنى', 'تصل إشارة ضعيفة خلف العائق'],
  ['Absorption', 'تحول طاقة الموجة إلى حرارة', 'ماء، أجسام، خرسانة سميكة', 'فقد كبير'],
  ['Scattering', 'تشتت في اتجاهات كثيرة', 'أسطح خشنة، أوراق شجر', 'طاقة أقل في كل اتجاه'],
]
export function PropagationLab() {
  const [q, set] = useSearchParams(),
    v = (q.get('v') ?? 'loss') as 'loss' | 'multi' | 'types'
  return (
    <div className="space-y-5">
      <Seg
        label="النموذج"
        value={v}
        onChange={x => set({ v: x }, { replace: true })}
        items={[
          { id: 'loss', label: 'فقد المسار والحوائط' },
          { id: 'multi', label: 'تعدد المسارات' },
          { id: 'types', label: 'سلوك الموجة' },
        ]}
      />
      {v === 'multi' ? (
        <Multipath />
      ) : v === 'types' ? (
        <div className="space-y-4">
          <Diagram id="obstacles" />
          <Table t={{ caption: 'شرح توضيحي للظواهر', head: ['الظاهرة', 'ماذا يحدث؟', 'مثال', 'النتيجة'], rows: PH }} />
        </div>
      ) : (
        <PathLoss />
      )}
    </div>
  )
}

const N0 = -92
export function CoverageLab() {
  const [ptx, setP] = useState(15),
    [n, setN] = useState(30),
    [wall, setW] = useState(3),
    [pos, setPos] = useState(15),
    [noise, setNo] = useState(N0)
  const calc = (f: number, std: 'bg' | 'a') =>
    RATES[std].map(([s, r]) => {
      const need = noise + s,
        max = ptx - wall - need
      return { r, s, d: 10 ** ((max - fspl(1, f)) / n) }
    })
  const B = [
    { n: '2.4 GHz', std: '802.11b/g', x: 200, c: 'var(--blue)', rings: calc(hz['2.4'], 'bg') },
    { n: '5 GHz', std: '802.11a', x: 570, c: 'var(--cyan)', rings: calc(hz['5'], 'a') },
  ]
  const mx = Math.max(B[0].rings[0].d, 1),
    k = 165 / mx
  const at = (r: (typeof B)[0]['rings']) => r.filter(x => x.d >= pos).at(-1)?.r ?? 0
  return (
    <Lab
      controls={
        <>
          <Slider label="قدرة الإرسال" value={ptx} min={0} max={20} unit="dBm" onChange={setP} />
          <Slider label="فقد العوائق" value={wall} min={0} max={20} unit="dB" onChange={setW} />
          <Slider label="مستوى الضوضاء" value={noise} min={-100} max={-70} unit="dBm" onChange={setNo} />
          <Slider label="معامل البيئة n" value={n} min={20} max={45} show={(n / 10).toFixed(1)} onChange={setN} />
          <Slider label="بُعد الجهاز" value={pos} min={1} max={Math.max(20, Math.ceil(mx))} unit="m" onChange={setPos} />
        </>
      }
      foot={
        <>
          <Note>
            كل حلقة أصغر تحتاج <bdi>SNR</bdi> أعلى. ابتعد بالجهاز وسيتدرج المعدل نزولًا بدل أن ينقطع فجأة.
          </Note>
          <Note tone="warn">
            زيادة قدرة نقطة الوصول وحدها لا تكفي: الجهاز يجب أن يصل صوته إليها أيضًا، وحدود القدرة تختلف بحسب الدولة
            والقناة.
          </Note>
          <Edu>
            المسافات تقديرية بنموذج أسّي (<bdi>n</bdi> = 2 فضاء حر، و3 إلى 4 داخل المباني)، وعتبات <bdi>SNR</bdi> من
            الشريحة 3. لا تعتمدها بديلًا عن مسح الموقع.
          </Edu>
        </>
      }
    >
      <Plot vb="0 0 770 390" label="حلقات التغطية ومعدل البيانات">
        {B.map(b => (
          <g key={b.n}>
            {b.rings.map((r, i) => (
              <circle
                key={r.r}
                cx={b.x}
                cy={195}
                r={Math.max(1, r.d * k)}
                fill={b.c}
                fillOpacity={0.09 + i * 0.02}
                stroke={b.c}
                strokeWidth={pos <= r.d && (b.rings[i + 1]?.d ?? 0) < pos ? 3 : 1}
              />
            ))}
            {b.rings
              .filter((_, i) => i % 2 === 0 || i === 7)
              .map(
                r =>
                  r.d * k > 22 && (
                    <text
                      key={r.r}
                      x={b.x}
                      y={195 - r.d * k + 13}
                      fontSize={10.5}
                      textAnchor="middle"
                      fill="var(--text)"
                    >
                      {r.r}
                    </text>
                  ),
              )}
            <circle cx={b.x} cy={195} r={5} fill="var(--text)" />
            {pos * k <= 184 && <Sta x={b.x + pos * k} y={195} c="var(--warn)" />}
            <text x={b.x} y={385} textAnchor="middle" fill="var(--text)" fontSize={14} fontWeight={700}>
              {b.n} ({b.std})
            </text>
          </g>
        ))}
      </Plot>
      <Read
        items={[
          ['المدى المقدّر 2.4 GHz', `${fmt(B[0].rings[0].d, 2)} m`],
          ['المدى المقدّر 5 GHz', `${fmt(B[1].rings[0].d, 2)} m`],
          ['معدل الجهاز 2.4', at(B[0].rings) ? `${at(B[0].rings)} Mbps` : 'خارج التغطية'],
          ['معدل الجهاز 5', at(B[1].rings) ? `${at(B[1].rings)} Mbps` : 'خارج التغطية'],
        ]}
      />
    </Lab>
  )
}
