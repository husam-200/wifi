import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Card, CopyBtn, KindTag, Note, Page, Rich, Seg, Src, Star2, Table, Tex, bidi } from '../components/ui'
import { FORMULAS } from '../data/formulas'
import {
  FREQ_UNITS,
  LEN_UNITS,
  TIME_UNITS,
  airtimeUs,
  autoUnit,
  ctsDuration,
  dbToRatio,
  dbmToMw,
  dbmToDbw,
  dbwToDbm,
  fmt,
  freqFromPeriod,
  linkBudget,
  msToTu,
  mwToDbm,
  parseNumber,
  periodFromFreq,
  ratioToDb,
  rtsDuration,
  sensitivityMargin,
  snr,
  tuToMs,
  wToDbw,
  wavelength,
} from '../lib/calc'

type V = Record<string, number>
interface Fd {
  k: string
  l: string
  d: string
  units?: Record<string, number>
  u?: string
  pos?: boolean
  nn?: boolean
  int?: boolean
}
interface Mode {
  id: string
  l: string
  f: Fd[]
  run: (v: V) => { r: [string, string][]; s: string[]; n?: string }
}
const n = (x: number) => fmt(x),
  ngs = (x: number) => (x < 0 ? `(${fmt(x)})` : fmt(x))
const mW = { mW: 1, W: 1000, µW: 0.001 }
const CALC: Record<string, Mode[]> = {
  freq: [
    {
      id: 't2f',
      l: 'من الزمن إلى التردد',
      f: [
        { k: 't', l: 'الزمن الدوري T', d: '1', units: { µs: TIME_UNITS['µs'], ns: 1e-9, ms: 1e-3, s: 1 }, pos: true },
      ],
      run: v => ({
        r: [['التردد', autoUnit(freqFromPeriod(v.t), FREQ_UNITS)]],
        s: [`T = ${n(v.t)} s`, 'f = 1 / T', `f = 1 / ${n(v.t)} = ${n(1 / v.t)} Hz`],
      }),
    },
    {
      id: 'f2t',
      l: 'من التردد إلى الزمن',
      f: [{ k: 'f', l: 'التردد f', d: '2.4', units: { GHz: 1e9, MHz: 1e6, kHz: 1e3, Hz: 1 }, pos: true }],
      run: v => ({
        r: [['الزمن الدوري', autoUnit(periodFromFreq(v.f), TIME_UNITS)]],
        s: [`f = ${n(v.f)} Hz`, 'T = 1 / f', `T = ${n(1 / v.f)} s`],
      }),
    },
  ],
  wavelength: [
    {
      id: 'l',
      l: 'الطول الموجي',
      f: [
        { k: 'f', l: 'التردد f', d: '2.4', units: { GHz: 1e9, MHz: 1e6, kHz: 1e3, Hz: 1 }, pos: true },
        { k: 'v', l: 'سرعة الموجة v', d: '300', units: { 'M m/s': 1e6, 'm/s': 1 }, pos: true },
      ],
      run: v => ({
        r: [
          ['الطول الموجي', `${n(wavelength(v.v, v.f))} m`],
          ['بوحدة أنسب', autoUnit(wavelength(v.v, v.f), LEN_UNITS)],
        ],
        s: ['λ = v / f', `λ = ${n(v.v)} / ${n(v.f)}`, `λ = ${n(v.v / v.f)} m`],
        n: v.v > 3e8 ? 'السرعة أكبر من سرعة الضوء في الفراغ، فراجع القيمة.' : undefined,
      }),
    },
  ],
  db: [
    {
      id: 'r',
      l: 'نسبة إلى dB',
      f: [
        { k: 'a', l: 'القدرة P₁', d: '16', units: mW, pos: true },
        { k: 'b', l: 'القدرة المرجعية P₀', d: '4', units: mW, pos: true },
      ],
      run: v => ({
        r: [['الفرق', `${n(ratioToDb(v.a, v.b))} dB`]],
        s: [
          'dB = 10 log₁₀(P₁ / P₀)',
          `P₁ / P₀ = ${n(v.a / v.b)}`,
          `10 × log₁₀(${n(v.a / v.b)}) = ${n(ratioToDb(v.a, v.b))} dB`,
        ],
        n: v.a > v.b ? 'قيمة موجبة: كسب.' : v.a < v.b ? 'قيمة سالبة: فقد.' : 'القدرتان متساويتان.',
      }),
    },
    {
      id: 'd',
      l: 'من dB إلى نسبة',
      f: [{ k: 'd', l: 'القيمة', d: '3', u: 'dB' }],
      run: v => ({
        r: [['النسبة', `× ${n(dbToRatio(v.d))}`]],
        s: ['P₁ / P₀ = 10^(dB / 10)', `10^(${n(v.d / 10)}) = ${n(dbToRatio(v.d))}`],
      }),
    },
  ],
  dbm: [
    {
      id: 'm',
      l: 'من القدرة إلى dBm',
      f: [{ k: 'p', l: 'القدرة', d: '100', units: mW, pos: true }],
      run: v => ({
        r: [['القدرة', `${n(mwToDbm(v.p))} dBm`]],
        s: ['dBm = 10 log₁₀(P / 1 mW)', `10 × log₁₀(${n(v.p)}) = ${n(mwToDbm(v.p))} dBm`],
      }),
    },
    {
      id: 'w',
      l: 'من dBm إلى القدرة',
      f: [{ k: 'd', l: 'القيمة', d: '-50', u: 'dBm' }],
      run: v => ({
        r: [
          ['القدرة', `${n(dbmToMw(v.d))} mW`],
          ['بالـ dBW', `${n(dbmToDbw(v.d))} dBW`],
        ],
        s: ['P = 10^(dBm / 10) mW', `10^(${n(v.d / 10)}) = ${n(dbmToMw(v.d))} mW`],
        n: v.d < 0 ? 'القيمة السالبة تعني أقل من 1 mW، وليست قدرة سالبة.' : undefined,
      }),
    },
  ],
  dbw: [
    {
      id: 'w',
      l: 'من القدرة إلى dBW',
      f: [{ k: 'p', l: 'القدرة', d: '1', units: { W: 1, mW: 0.001, kW: 1000 }, pos: true }],
      run: v => ({
        r: [
          ['القدرة', `${n(wToDbw(v.p))} dBW`],
          ['بالـ dBm', `${n(dbwToDbm(wToDbw(v.p)))} dBm`],
        ],
        s: ['dBW = 10 log₁₀(P / 1 W)', `10 × log₁₀(${n(v.p)}) = ${n(wToDbw(v.p))} dBW`, 'dBm = dBW + 30'],
      }),
    },
  ],
  sensitivity: [
    {
      id: 's',
      l: 'هامش الحساسية',
      f: [
        { k: 'r', l: 'RSSI', d: '-75', u: 'dBm' },
        { k: 's', l: 'حساسية المستقبل', d: '-90', u: 'dBm' },
      ],
      run: v => {
        const m = sensitivityMargin(v.r, v.s)
        return {
          r: [
            ['الهامش', `${n(m)} dB`],
            ['النتيجة', m >= 0 ? 'الإشارة مفهومة' : 'الإشارة غير مفهومة'],
          ],
          s: ['Margin = RSSI − Sensitivity', `${n(v.r)} − ${ngs(v.s)} = ${n(m)} dB`],
          n:
            m >= 0
              ? 'الإشارة أعلى من حد الحساسية. الجودة تعتمد أيضًا على SNR.'
              : 'الإشارة أضعف مما يستطيع المستقبل فهمه.',
        }
      },
    },
  ],
  snr: [
    {
      id: 's',
      l: 'SNR',
      f: [
        { k: 'r', l: 'RSSI', d: '-54', u: 'dBm' },
        { k: 'n', l: 'مستوى الضوضاء', d: '-90', u: 'dBm' },
      ],
      run: v => ({
        r: [['SNR', `${n(snr(v.r, v.n))} dB`]],
        s: ['SNR = RSSI − Noise', `${n(v.r)} − ${ngs(v.n)} = ${n(snr(v.r, v.n))} dB`],
        n:
          snr(v.r, v.n) <= 0 ? 'الضوضاء مساوية للإشارة أو أقوى منها: لا وصلة صالحة.' : 'الناتج فرق بوحدة dB، وليس dBm.',
      }),
    },
  ],
  link: [
    {
      id: 'l',
      l: 'ميزانية الوصلة',
      f: [
        { k: 'tx', l: 'قدرة الإرسال', d: '20', u: 'dBm' },
        { k: 'tg', l: 'كسب هوائي المرسل', d: '4', u: 'dBi' },
        { k: 'rg', l: 'كسب هوائي المستقبل', d: '4', u: 'dBi' },
        { k: 'c', l: 'فقد الكوابل (الطرفان معًا)', d: '4', u: 'dB', nn: true },
        { k: 'p', l: 'فقد المسار', d: '69', u: 'dB', nn: true },
        { k: 'x', l: 'فقد إضافي', d: '0', u: 'dB', nn: true },
      ],
      run: v => {
        const r = linkBudget({ tx: v.tx, txGain: v.tg, rxGain: v.rg, cable: v.c, path: v.p, extra: v.x })
        return {
          r: [['القدرة المستقبلة', `${n(r)} dBm`]],
          s: [
            'P_RX = P_TX + G_TX + G_RX − L_cable − L_path − L_extra',
            `${n(v.tx)} + ${ngs(v.tg)} + ${ngs(v.rg)} − ${n(v.c)} − ${n(v.p)} − ${n(v.x)}`,
            `= ${n(r)} dBm`,
          ],
          n: 'أدخل الفقد بقيمة موجبة؛ الحاسبة تطرحه.',
        }
      },
    },
  ],
  airtime: [
    {
      id: 'a',
      l: 'زمن الإرسال',
      f: [
        { k: 'b', l: 'حجم البيانات', d: '1024', u: 'Byte', pos: true, int: true },
        { k: 'r', l: 'معدل البيانات', d: '54', u: 'Mbps', pos: true },
      ],
      run: v => ({
        r: [
          ['زمن البتات', `${n(airtimeUs(v.b, v.r))} µs`],
          ['عدد البتات', `${n(v.b * 8)} bit`],
        ],
        s: [
          'bits = bytes × 8',
          `${n(v.b)} × 8 = ${n(v.b * 8)} bit`,
          `${n(v.b * 8)} / ${n(v.r)} Mbps = ${n(airtimeUs(v.b, v.r))} µs`,
        ],
        n: 'زمن مثالي للبيانات فقط، دون Preamble وSIFS وACK.',
      }),
    },
  ],
  tu: [
    {
      id: 't',
      l: 'من TU إلى ms',
      f: [{ k: 't', l: 'Beacon Interval', d: '100', u: 'TU', pos: true }],
      run: v => ({
        r: [
          ['الزمن', `${n(tuToMs(v.t))} ms`],
          ['Beacons في الثانية', n(1000 / tuToMs(v.t))],
        ],
        s: ['1 TU = 1024 µs', `${n(v.t)} × 1024 = ${n(v.t * 1024)} µs`, `= ${n(tuToMs(v.t))} ms`],
      }),
    },
    {
      id: 'm',
      l: 'من ms إلى TU',
      f: [{ k: 'm', l: 'الزمن', d: '102.4', u: 'ms', pos: true }],
      run: v => ({
        r: [['Beacon Interval', `${n(msToTu(v.m))} TU`]],
        s: ['TU = (ms × 1000) / 1024', `${n(v.m * 1000)} / 1024 = ${n(msToTu(v.m))} TU`],
      }),
    },
  ],
  duration: [
    {
      id: 'd',
      l: 'مدة RTS وCTS',
      f: [
        { k: 's', l: 'SIFS', d: '10', u: 'µs', nn: true },
        { k: 'c', l: 'زمن CTS', d: '30', u: 'µs', nn: true },
        { k: 'd', l: 'زمن DATA', d: '200', u: 'µs', nn: true },
        { k: 'a', l: 'زمن ACK', d: '30', u: 'µs', nn: true },
      ],
      run: v => {
        const t = { sifs: v.s, cts: v.c, data: v.d, ack: v.a }
        return {
          r: [
            ['Duration في RTS', `${n(rtsDuration(t))} µs`],
            ['Duration في CTS', `${n(ctsDuration(t))} µs`],
          ],
          s: [
            'D(RTS) = CTS + 3×SIFS + DATA + ACK',
            `${n(v.c)} + 3×${n(v.s)} + ${n(v.d)} + ${n(v.a)} = ${n(rtsDuration(t))} µs`,
            'D(CTS) = D(RTS) − CTS − SIFS',
            `${n(rtsDuration(t))} − ${n(v.c)} − ${n(v.s)} = ${n(ctsDuration(t))} µs`,
          ],
          n: 'زمن RTS نفسه لا يدخل في مدته.',
        }
      },
    },
  ],
}
function Calc({ id }: { id: string }) {
  const modes = CALC[id],
    [m, setM] = useState(modes[0].id),
    M = modes.find(x => x.id === m)!
  return (
    <div>
      <h3 className="mb-3 text-lg">الحاسبة</h3>
      {modes.length > 1 && (
        <div className="mb-3">
          <Seg label="اتجاه الحساب" value={m} onChange={setM} items={modes.map(x => ({ id: x.id, label: x.l }))} />
        </div>
      )}
      <Form key={m} m={M} />
    </div>
  )
}
function Form({ m }: { m: Mode }) {
  const [raw, setRaw] = useState<Record<string, string>>(Object.fromEntries(m.f.map(f => [f.k, f.d]))),
    [un, setUn] = useState<Record<string, string>>(
      Object.fromEntries(m.f.filter(f => f.units).map(f => [f.k, Object.keys(f.units!)[0]])),
    )
  const err: Record<string, string> = {},
    v: V = {}
  for (const f of m.f) {
    const x = parseNumber(raw[f.k])
    if (x === null) err[f.k] = raw[f.k].trim() ? 'أدخل رقمًا صالحًا' : 'هذا الحقل مطلوب'
    else if (f.pos && x <= 0) err[f.k] = 'يجب أن تكون القيمة أكبر من صفر'
    else if (f.nn && x < 0) err[f.k] = 'أدخل قيمة موجبة أو صفرًا'
    else if (f.int && !Number.isInteger(x)) err[f.k] = 'أدخل عددًا صحيحًا'
    else v[f.k] = x * (f.units ? f.units[un[f.k]] : 1)
  }
  const out = Object.keys(err).length ? null : m.run(v)
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-3">
        {m.f.map(f => (
          <div key={f.k}>
            <label className="mb-1 block text-sm font-semibold" htmlFor={`f-${f.k}`}>
              {bidi(f.l)}
            </label>
            <div className="flex gap-2" dir="ltr">
              <input
                id={`f-${f.k}`}
                className="inp font-mono"
                inputMode="decimal"
                value={raw[f.k]}
                aria-invalid={!!err[f.k]}
                aria-describedby={err[f.k] ? `e-${f.k}` : undefined}
                onChange={e => setRaw({ ...raw, [f.k]: e.target.value })}
              />
              {f.units ? (
                <select
                  aria-label={`وحدة ${f.l}`}
                  className="inp !w-28"
                  value={un[f.k]}
                  onChange={e => setUn({ ...un, [f.k]: e.target.value })}
                >
                  {Object.keys(f.units).map(u => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              ) : (
                <span className="grid w-16 shrink-0 place-items-center font-mono text-muted">{f.u}</span>
              )}
            </div>
            {err[f.k] && (
              <p id={`e-${f.k}`} role="alert" className="mt-1 text-sm text-errt">
                {err[f.k]}
              </p>
            )}
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-bg2 p-4" aria-live="polite">
        {out ? (
          <>
            <dl className="space-y-2">
              {out.r.map(([k, x]) => (
                <div key={k} className="flex flex-wrap items-baseline justify-between gap-2">
                  <dt className="text-muted">{bidi(k)}</dt>
                  <dd className="font-mono text-xl font-bold text-cyant" data-testid="result">
                    {bidi(x)}
                  </dd>
                </div>
              ))}
            </dl>
            <ol className="mt-4 space-y-1 border-t border-line pt-3 text-left font-mono text-sm" dir="ltr">
              {out.s.map(s => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            {out.n && <p className="mt-3 text-sm text-muted">{bidi(out.n)}</p>}
            <CopyBtn text={[...out.s, ...out.r.map(x => x.join(': '))].join('\n')} label="نسخ الحل" />
          </>
        ) : (
          <p className="text-muted">صحّح المدخلات لعرض النتيجة.</p>
        )}
      </div>
    </div>
  )
}
export default function Formulas() {
  const [p, set] = useSearchParams(),
    f = FORMULAS.find(x => x.id === p.get('f')) ?? FORMULAS[0]
  return (
    <Page title="القوانين والحاسبات" sub="القانون ورموزه، مثال محلول، وحاسبة تعرض خطوات الحل.">
      <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label="القوانين" className="flex gap-1 overflow-x-auto lg:sticky lg:top-20 lg:flex-col lg:self-start">
          {FORMULAS.map(x => (
            <button
              key={x.id}
              aria-current={x.id === f.id ? 'true' : undefined}
              onClick={() => set({ f: x.id }, { replace: true })}
              className={`shrink-0 rounded-lg px-3 py-2 text-start text-[.92rem] ${x.id === f.id ? 'bg-blue/15 font-bold text-bluet' : 'text-muted hover:bg-card2 hover:text-text'}`}
            >
              {bidi(x.name)}
            </button>
          ))}
        </nav>
        <Card className="min-w-0 space-y-6 !p-6">
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <h2 className="text-2xl">{bidi(f.name)}</h2>
              <p className="text-muted">{bidi(f.when)}</p>
            </div>
            <Star2 m={{ ref: `formula:${f.id}`, title: f.name, to: `/formulas?f=${f.id}`, kind: 'قانون' }} />
          </div>
          <div className="text-xl">
            {f.tex.map(t => (
              <Tex block key={t}>
                {t}
              </Tex>
            ))}
          </div>
          <Calc key={f.id} id={f.id} />
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="mb-2">الرموز</h3>
              <Table t={{ head: ['الرمز', 'المعنى', 'الوحدة'], rows: f.symbols }} />
            </div>
            <div>
              <h3 className="mb-2">خطوات الحل</h3>
              <ol className="list-decimal space-y-1 ps-6">
                {f.steps.map(s => (
                  <li key={s}>
                    <Rich>{s}</Rich>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <KindTag k="example" />
              <p className="mt-2 font-semibold">{bidi(f.example.problem)}</p>
              <ol className="mt-1 text-left font-mono text-sm" dir="ltr">
                {f.example.solution.map(s => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
            <details>
              <summary className="font-bold">تمرين</summary>
              <p className="mt-2">{bidi(f.exercise.problem)}</p>
              <details className="mt-2">
                <summary className="text-bluet">أظهر الحل</summary>
                <p className="mt-1">{bidi(f.exercise.answer)}</p>
              </details>
            </details>
          </div>
          {f.note && (
            <Note>
              <KindTag k="extra" /> {bidi(f.note)}
            </Note>
          )}
          <div className="flex flex-wrap items-center gap-3">
            {f.src && <Src s={f.src} />}
            <Link className="font-bold text-bluet hover:underline" to={`/lesson/${f.lesson}`}>
              افتح الدرس
            </Link>
          </div>
        </Card>
      </div>
    </Page>
  )
}
