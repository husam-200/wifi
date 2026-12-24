import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Note, Seg, Slider, bidi } from '../components/ui'
import { ctsDuration, rtsDuration } from '../lib/calc'
import { Controls, Edu, tx, usePlayer } from './kit'

type K = 'frame' | 'nav' | 'wait' | 'lost'
interface Ev {
  lane: number
  at: number
  len: number
  l: string
  k: K
  c?: string
}
interface Step {
  title: string
  text: string
  from?: number
  to?: number
  ev?: Ev[]
  lost?: boolean
  f?: string
  bcast?: boolean
}
interface Sim {
  lanes: string[]
  steps: Step[]
  note: string
  unit: string
}
const COL = { mgmt: 'var(--blue)', ctrl: 'var(--cyan)', data: 'var(--ok)' }

/** Sequence diagram + time track. Both read the same steps up to the current one. */
function Runner({ sim }: { sim: Sim }) {
  const p = usePlayer(sim.steps.length),
    vis = sim.steps.slice(0, p.i + 1),
    st = sim.steps[p.i],
    n = sim.lanes.length
  const evs = vis.flatMap((s, i) => (s.ev ?? []).map(e => ({ ...e, now: i === p.i }))),
    end = Math.max(1, ...sim.steps.flatMap(s => (s.ev ?? []).map(e => e.at + e.len)))
  const X = (t: number) => 90 + (t / end) * 660,
    LX = (i: number) => 90 + (i * 590) / (n - 1),
    arrows = vis.filter(s => s.from !== undefined),
    shown = arrows.slice(-7),
    rows = 7
  return (
    <div className="space-y-4">
      <Controls p={p} />
      <div className="card p-4" aria-live="polite">
        <p className="font-bold">
          {p.i + 1}. {bidi(st.title)}
        </p>
        <p className="mt-1">{bidi(st.text)}</p>
        {st.f && (
          <Link className="mt-2 inline-block text-sm font-bold text-bluet hover:underline" to={`/analyzer?f=${st.f}`}>
            افحص هذا الإطار في المحلل
          </Link>
        )}
      </div>
      <div dir="ltr" className="overflow-x-auto rounded-xl border border-line bg-bg2">
        <svg
          viewBox={`0 0 770 ${70 + rows * 36}`}
          direction="ltr"
          role="img"
          aria-label="تسلسل الإطارات"
          className="block w-full min-w-[560px]"
        >
          {sim.lanes.map((l, i) => (
            <g key={l}>
              <rect
                x={LX(i) - 62}
                y={8}
                width={124}
                height={30}
                rx={7}
                fill="var(--card2)"
                stroke={st.from === i || st.to === i ? 'var(--cyan)' : 'var(--line2)'}
                strokeWidth={2}
              />
              <text x={LX(i)} y={28} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--text)">
                {l}
              </text>
              <line x1={LX(i)} x2={LX(i)} y1={38} y2={64 + rows * 36} stroke="var(--line2)" strokeDasharray="4 5" />
            </g>
          ))}
          {shown.map((s, i) => {
            const y = 72 + i * 36,
              a = LX(s.from!),
              full = LX(s.to!),
              b = s.lost ? a + (full - a) * 0.55 : full,
              d = b > a ? 1 : -1,
              now = s === st,
              c = s.lost ? 'var(--err)' : now ? 'var(--cyan)' : 'var(--muted)'
            return (
              <g key={arrows.length - shown.length + i} opacity={now ? 1 : 0.75}>
                <line
                  x1={a}
                  x2={b - d * 4}
                  y1={y}
                  y2={y}
                  stroke={c}
                  strokeWidth={now ? 3.4 : 2}
                  strokeDasharray={s.bcast ? '7 4' : undefined}
                />
                {s.lost ? (
                  <text x={b} y={y + 7} textAnchor="middle" fontSize={20} fontWeight={700} fill="var(--err)">
                    ✕
                  </text>
                ) : (
                  <path
                    d={`M${b - d * 11} ${y - 6}L${b - d} ${y}L${b - d * 11} ${y + 6}`}
                    fill="none"
                    stroke={c}
                    strokeWidth={now ? 3 : 2}
                  />
                )}
                <text
                  x={(a + full) / 2}
                  y={y - 6}
                  textAnchor="middle"
                  fontSize={12.5}
                  fontWeight={now ? 700 : 500}
                  fill="var(--text)"
                  stroke="var(--bg2)"
                  strokeWidth={4}
                  paintOrder="stroke"
                >
                  {s.title}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      {sim.steps.some(s => s.ev) && (
        <div dir="ltr" className="overflow-x-auto rounded-xl border border-line bg-bg2">
          <svg
            viewBox={`0 0 770 ${n * 58 + 44}`}
            direction="ltr"
            role="img"
            aria-label="المخطط الزمني"
            className="block w-full min-w-[640px]"
          >
            {sim.lanes.map((l, i) => (
              <g key={l}>
                <text x={80} y={i * 58 + 38} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--text)">
                  {l.split(' (')[0]}
                </text>
                <line x1={90} x2={750} y1={i * 58 + 50} y2={i * 58 + 50} stroke="var(--line2)" />
              </g>
            ))}
            {evs.map((e, i) => {
              const x = X(e.at),
                w = Math.max(2, X(e.at + e.len) - x),
                nav = e.k === 'nav',
                c =
                  e.k === 'lost'
                    ? 'var(--err)'
                    : nav
                      ? 'var(--warn)'
                      : e.k === 'wait'
                        ? 'var(--muted)'
                        : (e.c ?? 'var(--blue)'),
                y = e.lane * 58 + (nav ? 26 : 16)
              return (
                <g key={i}>
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={nav ? 24 : 34}
                    rx={3}
                    fill={c}
                    fillOpacity={e.k === 'wait' ? 0.12 : e.now ? 0.5 : 0.25}
                    stroke={c}
                    strokeWidth={e.now ? 2.5 : 1}
                    strokeDasharray={e.k === 'wait' ? '3 3' : undefined}
                  />
                  {w > e.l.length * 6 && (
                    <text
                      x={x + w / 2}
                      y={y + (nav ? 16 : 22)}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight={600}
                      fill="var(--text)"
                    >
                      {e.l}
                    </text>
                  )}
                </g>
              )
            })}
            <text {...tx} x={90} y={n * 58 + 26}>
              0
            </text>
            <text {...tx} x={750} y={n * 58 + 26} textAnchor="end">
              {end} {sim.unit}
            </text>
          </svg>
        </div>
      )}
      <Note>{bidi(sim.note)}</Note>
    </div>
  )
}

const scan = (passive: boolean): Sim =>
  passive
    ? {
        lanes: ['STA', 'AP (ch 1)', 'AP (ch 6)'],
        unit: 'ms',
        note: 'المسح السلبي لا يرسل شيئًا، لكنه أبطأ: يجب أن ينتظر على كل قناة أكثر من فترة Beacon (102.4 ms). وقد يفوته Beacon إذا غادر القناة مبكرًا.',
        steps: [
          {
            title: 'Tune to channel 1',
            text: 'ينتقل العميل إلى القناة 1 ويستمع فقط.',
            ev: [{ lane: 0, at: 0, len: 110, l: 'listen ch 1 (110 ms)', k: 'wait' }],
          },
          {
            title: 'Beacon (ch 1)',
            text: 'تبث AP إطار Beacon دوريًا. يسجل العميل الاسم والقناة والقدرات وقوة الإشارة.',
            from: 1,
            to: 0,
            f: 'beacon',
            bcast: true,
            ev: [{ lane: 1, at: 70, len: 6, l: 'B', k: 'frame' }],
          },
          {
            title: 'Tune to channel 6',
            text: 'بعد انتهاء مدة الاستماع ينتقل إلى القناة التالية. هنا اختصرنا إلى قناتين.',
            ev: [{ lane: 0, at: 110, len: 110, l: 'listen ch 6 (110 ms)', k: 'wait' }],
          },
          {
            title: 'Beacon (ch 6)',
            text: 'يلتقط Beacon من نقطة أخرى تحمل الاسم نفسه أو غيره.',
            from: 2,
            to: 0,
            bcast: true,
            ev: [{ lane: 2, at: 185, len: 6, l: 'B', k: 'frame' }],
          },
          { title: 'Select the best AP', text: 'يقارن العميل النتائج ويختار نقطة للانضمام.' },
        ],
      }
    : {
        lanes: ['STA', 'AP (ch 1)', 'AP (ch 6)'],
        unit: 'ms',
        note: 'المسح النشط أسرع لأنه لا ينتظر Beacon، لكنه يضيف حركة إدارة إلى الوسط. زمن الانتظار 20 ms قيمة توضيحية.',
        steps: [
          { title: 'Tune to channel 1', text: 'ينتقل العميل إلى القناة 1.' },
          {
            title: 'Probe Request (Wildcard SSID)',
            text: 'يرسل العميل الطلب إلى Broadcast وبطول SSID = 0، أي «من هنا؟».',
            from: 0,
            to: 1,
            f: 'probe-req',
            bcast: true,
            ev: [{ lane: 0, at: 0, len: 2, l: 'PR', k: 'frame' }],
          },
          {
            title: 'Probe Response',
            text: 'ترد AP مباشرة على العميل بمعلومات تشبه Beacon، دون عنصر TIM.',
            from: 1,
            to: 0,
            f: 'probe-resp',
            ev: [{ lane: 1, at: 5, len: 2, l: 'PS', k: 'frame' }],
          },
          {
            title: 'ACK',
            text: 'الإطار موجه Unicast، لذلك يقره العميل.',
            from: 0,
            to: 1,
            f: 'ack',
            ev: [
              { lane: 0, at: 7.5, len: 1, l: 'A', k: 'frame', c: COL.ctrl },
              { lane: 0, at: 9, len: 11, l: 'wait', k: 'wait' },
            ],
          },
          {
            title: 'Probe Request (ch 6)',
            text: 'ينتقل إلى القناة 6 ويكرر السؤال.',
            from: 0,
            to: 2,
            bcast: true,
            ev: [{ lane: 0, at: 20, len: 2, l: 'PR', k: 'frame' }],
          },
          {
            title: 'Probe Response (ch 6)',
            text: 'ترد النقطة الثانية.',
            from: 2,
            to: 0,
            ev: [{ lane: 2, at: 26, len: 2, l: 'PS', k: 'frame' }],
          },
          {
            title: 'ACK',
            text: 'ثم يختار العميل النقطة الأنسب.',
            from: 0,
            to: 2,
            ev: [{ lane: 0, at: 28.5, len: 1, l: 'A', k: 'frame', c: COL.ctrl }],
          },
        ],
      }
const auth: Sim = {
  lanes: ['STA', 'AP'],
  unit: 'µs',
  note: 'المصادقة والارتباط خطوتان مختلفتان. Open System لا يعني شبكة بلا كلمة مرور؛ في WPA2 يجري 4-Way Handshake بعد الارتباط (إضافة توضيحية).',
  steps: [
    { title: 'Authentication (SEQ 1)', text: 'يبدأ العميل المصادقة بخوارزمية Open System (0).', from: 0, to: 1 },
    {
      title: 'ACK',
      text: 'كل إطار إدارة موجه يُقَر بـ ACK. سنخفي الإقرارات التالية للاختصار.',
      from: 1,
      to: 0,
      f: 'ack',
    },
    {
      title: 'Authentication (SEQ 2, Successful)',
      text: 'ترد AP بالحالة Successful. هذا الإطار مطابق للقطة الشريحة 17.',
      from: 1,
      to: 0,
      f: 'auth',
    },
    {
      title: 'Association Request',
      text: 'يطلب العميل الانضمام ويرسل قدراته ومعدلاته واسم الشبكة.',
      from: 0,
      to: 1,
      f: 'assoc-req',
    },
    {
      title: 'Association Response (AID)',
      text: 'تقبل AP وتعطي رقم ارتباط AID. أصبح العميل عضوًا في BSS.',
      from: 1,
      to: 0,
      f: 'assoc-resp',
    },
    {
      title: 'EAPOL 1–4 (WPA2)',
      text: 'إضافة: في الشبكة المحمية يتبادلان أربع رسائل لاشتقاق مفاتيح التشفير.',
      from: 1,
      to: 0,
    },
    { title: 'Data', text: 'يبدأ نقل البيانات.', from: 0, to: 1, f: 'data' },
  ],
}

const SL = 9,
  SI = 10,
  DI = 28,
  AK = 30
function csma(b1: number, b2: number, data: number): Sim {
  const steps: Step[] = [
    {
      title: 'Channel busy',
      text: 'تجهز المحطتان إطارًا، لكن AP ترسل الآن. الوسط مشغول، فتنتظران.',
      ev: [{ lane: 2, at: 0, len: 60, l: 'Busy', k: 'frame', c: COL.data }],
    },
    {
      title: 'DIFS',
      text: `خلا الوسط. تنتظر كل محطة DIFS = ${DI} µs للتأكد أنه بقي خاليًا.`,
      ev: [0, 1].map(l => ({ lane: l, at: 60, len: DI, l: 'DIFS', k: 'wait' as K })),
    },
  ]
  const s = 60 + DI,
    w = Math.min(b1, b2)
  steps.push({
    title: 'Random backoff',
    text: `اختارت A العدد ${b1} واختارت B العدد ${b2}. ينقص العداد واحدًا كل Slot (${SL} µs) ما دام الوسط خاليًا.`,
    ev: [0, 1].map(l => ({ lane: l, at: s, len: Math.max(1, w * SL), l: `BO ${l ? b2 : b1}`, k: 'wait' as K })),
  })
  const t = s + w * SL
  if (b1 === b2) {
    steps.push(
      {
        title: 'Collision',
        text: 'وصل العدادان إلى الصفر معًا فأرسلت المحطتان في اللحظة نفسها. CSMA/CA يقلل التصادم ولا يمنعه تمامًا.',
        from: 0,
        to: 2,
        lost: true,
        ev: [0, 1].map(l => ({ lane: l, at: t, len: data, l: 'DATA ✕', k: 'lost' as K })),
      },
      {
        title: 'No ACK',
        text: 'لم تستلم أي محطة ACK، فتستنتج الفشل. المحطة لا تستطيع كشف التصادم أثناء الإرسال لأنها Half Duplex.',
        ev: [0, 1].map(l => ({ lane: l, at: t + data, len: SI + AK, l: 'no ACK', k: 'wait' as K })),
      },
      {
        title: 'Double the window and retry',
        text: 'تضاعف كل محطة نافذة التنافس CW وتختار عددًا جديدًا، وترسل لاحقًا مع Retry = 1. جرّب الآن عددين مختلفين.',
      },
    )
  } else {
    const W = b1 < b2 ? 0 : 1,
      L = 1 - W,
      n = ['STA-A', 'STA-B'],
      rest = Math.abs(b1 - b2),
      e = t + data + SI + AK
    steps.push(
      {
        title: `DATA (${n[W]})`,
        text: `وصلت ${n[W]} إلى الصفر أولًا فأرسلت. جمّدت ${n[L]} عدادها عند ${rest}.`,
        from: W,
        to: 2,
        f: 'data',
        ev: [
          { lane: W, at: t, len: data, l: 'DATA', k: 'frame', c: COL.data },
          { lane: L, at: t, len: data + SI + AK, l: `frozen ${rest}`, k: 'nav' },
        ],
      },
      {
        title: 'SIFS + ACK',
        text: `بعد SIFS = ${SI} µs تقر AP بالاستلام. SIFS أقصر من DIFS فلا يسبق أحدٌ الإقرار.`,
        from: 2,
        to: W,
        f: 'ack',
        ev: [{ lane: 2, at: t + data + SI, len: AK, l: 'ACK', k: 'frame', c: COL.ctrl }],
      },
      {
        title: 'DIFS + remaining backoff',
        text: `تنتظر ${n[L]} مدة DIFS ثم تكمل من ${rest}، ولا تبدأ من جديد.`,
        ev: [{ lane: L, at: e, len: DI + rest * SL, l: `DIFS+${rest}`, k: 'wait' }],
      },
      {
        title: `DATA (${n[L]})`,
        text: `جاء دور ${n[L]}.`,
        from: L,
        to: 2,
        ev: [{ lane: L, at: e + DI + rest * SL, len: data, l: 'DATA', k: 'frame', c: COL.data }],
      },
      {
        title: 'ACK',
        text: 'أُقر الإرسال الثاني. نجح الإطاران دون تصادم.',
        from: 2,
        to: L,
        ev: [{ lane: 2, at: e + DI + rest * SL + data + SI, len: AK, l: 'ACK', k: 'frame', c: COL.ctrl }],
      },
    )
  }
  return {
    lanes: ['STA-A', 'STA-B', 'AP'],
    steps,
    unit: 'µs',
    note: 'مخطط الشريحة 18 لا يذكر DIFS ولا تجميد العداد؛ أضيفا هنا وفق المعيار. الأزمنة مفترضة: SIFS 10، DIFS 28، Slot 9 µs.',
  }
}
export function rtsSim(t: { sifs: number; cts: number; data: number; ack: number }, on: boolean): Sim {
  const R = 40,
    d1 = rtsDuration(t),
    d2 = ctsDuration(t),
    a = R + t.sifs,
    b = a + t.cts + t.sifs,
    c = b + t.data + t.sifs
  if (!on)
    return {
      lanes: ['STA-A', 'AP', 'STA-B (hidden)'],
      unit: 'µs',
      note: 'المحطتان لا تسمعان بعضهما (Hidden Node). فعّل RTS/CTS وأعد التجربة. مفهوم Hidden Node إضافة توضيحية.',
      steps: [
        {
          title: 'DATA (A)',
          text: 'ترى A الوسط خاليًا فترسل إلى AP.',
          from: 0,
          to: 1,
          ev: [{ lane: 0, at: 0, len: t.data, l: 'DATA', k: 'frame', c: COL.data }],
        },
        {
          title: 'DATA (B)',
          text: 'B لا تسمع A، فتظن الوسط خاليًا وترسل أيضًا.',
          from: 2,
          to: 1,
          lost: true,
          ev: [{ lane: 2, at: t.data * 0.4, len: t.data, l: 'DATA', k: 'lost' }],
        },
        {
          title: 'Collision at the AP',
          text: 'اختلط الإطاران عند AP، ففشل FCS ولم يُرسل ACK. ضاع زمن إطار كامل.',
          ev: [{ lane: 1, at: t.data * 0.4, len: t.data * 0.6, l: 'collision', k: 'lost' }],
        },
      ],
    }
  return {
    lanes: ['STA-A', 'AP', 'STA-B (hidden)'],
    unit: 'µs',
    note: `Duration في RTS = ${t.cts} + 3×${t.sifs} + ${t.data} + ${t.ack} = ${d1} µs. وفي CTS = ${d1} − ${t.cts} − ${t.sifs} = ${d2} µs. زمن RTS نفسه (${R} µs هنا) لا يدخل في مدته.`,
    steps: [
      {
        title: 'RTS',
        text: `الإطار أكبر من RTS threshold، فتطلب A الوسط أولًا. Duration = ${d1} µs تغطي كل ما سيأتي بعد RTS.`,
        from: 0,
        to: 1,
        f: 'rts',
        ev: [{ lane: 0, at: 0, len: R, l: 'RTS', k: 'frame', c: COL.ctrl }],
      },
      {
        title: 'SIFS',
        text: `فاصل قصير ${t.sifs} µs. لا تستطيع محطة أخرى المقاطعة لأنها تحتاج إلى DIFS الأطول.`,
        ev: [{ lane: 1, at: R, len: t.sifs, l: 'SIFS', k: 'wait' }],
      },
      {
        title: 'CTS',
        text: `تأذن AP لـ A. تسمعها B التي لم تسمع RTS، فتضبط NAV = ${d2} µs وتصمت.`,
        from: 1,
        to: 0,
        f: 'cts',
        ev: [
          { lane: 1, at: a, len: t.cts, l: 'CTS', k: 'frame', c: COL.ctrl },
          { lane: 2, at: a + t.cts, len: d2, l: `NAV ${d2}`, k: 'nav' },
        ],
      },
      {
        title: 'DATA',
        text: 'بعد SIFS ترسل A البيانات والوسط محجوز لها. ما زال NAV لدى B يتناقص.',
        from: 0,
        to: 1,
        f: 'data',
        ev: [{ lane: 0, at: b, len: t.data, l: 'DATA', k: 'frame', c: COL.data }],
      },
      {
        title: 'ACK',
        text: 'بعد SIFS تقر AP بالاستلام الصحيح.',
        from: 1,
        to: 0,
        f: 'ack',
        ev: [{ lane: 1, at: c, len: t.ack, l: 'ACK', k: 'frame', c: COL.ctrl }],
      },
      { title: 'NAV = 0', text: 'انتهى الحجز لحظة نهاية ACK. تعود B إلى التنافس بـ DIFS وBackoff.' },
    ],
  }
}
function frag(n: number, lost: number): Sim {
  const steps: Step[] = [],
    F = 120
  let t = 0
  const one = (i: number, fail: boolean, retry: boolean) => {
    const last = i === n - 1,
      d = last ? SI + AK : 3 * SI + 2 * AK + F
    steps.push({
      title: `Fragment ${i}${retry ? ' (Retry = 1)' : ''}`,
      text: fail
        ? `تلف الجزء ${i} أثناء الإرسال.`
        : `الجزء ${i}: Fragment Number = ${i} وMore Fragments = ${last ? 0 : 1}. Duration = ${d} µs ${last ? 'تغطي ACK فقط لأنه الأخير.' : `تغطي حتى نهاية ACK ${i + 1}.`}`,
      from: 0,
      to: 1,
      lost: fail,
      ev: [
        { lane: 0, at: t, len: F, l: `Frag ${i}`, k: fail ? 'lost' : 'frame', c: COL.data },
        ...(!fail ? [{ lane: 2, at: t + F, len: d, l: `NAV ${d}`, k: 'nav' as K }] : []),
      ],
    })
    if (fail) {
      steps.push({
        title: 'No ACK',
        text: 'لم يصل إقرار. يعيد المرسل هذا الجزء فقط بعد التنافس من جديد، لا الإطار كله.',
        ev: [{ lane: 0, at: t + F, len: 70, l: 'timeout+BO', k: 'wait' }],
      })
      t += F + 70
      one(i, false, true)
      return
    }
    steps.push({
      title: `ACK ${i}`,
      text: last
        ? 'أُقر الجزء الأخير، ويجمع المستقبل الأجزاء بالترتيب. Duration = 0.'
        : `Duration في ACK ${i} = ${d} − ${AK} − ${SI} = ${d - AK - SI} µs، فيمتد الحجز إلى الجزء التالي.`,
      from: 1,
      to: 0,
      ev: [{ lane: 1, at: t + F + SI, len: AK, l: 'ACK', k: 'frame', c: COL.ctrl }],
    })
    t += F + SI + AK + SI
  }
  for (let i = 0; i < n; i++) one(i, i === lost, false)
  return {
    lanes: ['Sender', 'Receiver', 'Others'],
    steps,
    unit: 'µs',
    note: 'قاعدة الشريحة 21: مدة Fragment X حتى نهاية ACK X+1، ومدة ACK X = مدة Fragment X − ACK − SIFS. الأزمنة هنا مفترضة: Fragment 120، ACK 30، SIFS 10 µs.',
  }
}
const TABS = [
  { id: 'active', label: 'المسح' },
  { id: 'auth', label: 'المصادقة والارتباط' },
  { id: 'csma', label: 'CSMA/CA' },
  { id: 'rts', label: 'RTS/CTS وNAV' },
  { id: 'frag', label: 'التجزئة' },
]
export default function ProtocolsLab() {
  const [q, set] = useSearchParams(),
    s = TABS.some(t => t.id === q.get('s')) ? q.get('s')! : 'active'
  const [pas, setPas] = useState(false),
    [b1, setB1] = useState(3),
    [b2, setB2] = useState(7),
    [on, setOn] = useState(true),
    [t, setT] = useState({ sifs: 10, cts: 30, data: 200, ack: 30 }),
    [n, setN] = useState(3),
    [lost, setLost] = useState(-1)
  const sim = useMemo(
    () =>
      s === 'active'
        ? scan(pas)
        : s === 'auth'
          ? auth
          : s === 'csma'
            ? csma(b1, b2, 150)
            : s === 'rts'
              ? rtsSim(t, on)
              : frag(n, Math.min(lost, n - 1)),
    [s, pas, b1, b2, on, t, n, lost],
  )
  return (
    <div className="space-y-5">
      <Seg label="البروتوكول" items={TABS} value={s} onChange={x => set({ s: x }, { replace: true })} />
      {s !== 'auth' && (
        <div className="card grid gap-x-6 gap-y-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
          {s === 'active' && (
            <Seg
              label="نوع المسح"
              value={pas ? 'p' : 'a'}
              onChange={v => setPas(v === 'p')}
              items={[
                { id: 'a', label: 'نشط Active' },
                { id: 'p', label: 'سلبي Passive' },
              ]}
            />
          )}
          {s === 'csma' && (
            <>
              <Slider label="Backoff للمحطة A" value={b1} min={0} max={15} unit="slots" onChange={setB1} />
              <Slider label="Backoff للمحطة B" value={b2} min={0} max={15} unit="slots" onChange={setB2} />
              <button
                className="btn self-center"
                onClick={() => {
                  setB1(Math.floor(Math.random() * 16))
                  setB2(Math.floor(Math.random() * 16))
                }}
              >
                اختيار عشوائي
              </button>
              <button className="btn self-center" onClick={() => setB2(b1)}>
                إحداث تصادم
              </button>
            </>
          )}
          {s === 'rts' && (
            <>
              <Seg
                label="الحماية"
                value={on ? 'y' : 'n'}
                onChange={v => setOn(v === 'y')}
                items={[
                  { id: 'y', label: 'مع RTS/CTS' },
                  { id: 'n', label: 'دونها' },
                ]}
              />
              <Slider label="SIFS" value={t.sifs} min={5} max={30} unit="µs" onChange={sifs => setT({ ...t, sifs })} />
              <Slider
                label="DATA"
                value={t.data}
                min={100}
                max={1000}
                step={10}
                unit="µs"
                onChange={data => setT({ ...t, data })}
              />
              <Slider
                label="CTS وACK"
                value={t.cts}
                min={20}
                max={60}
                unit="µs"
                onChange={v => setT({ ...t, cts: v, ack: v })}
              />
            </>
          )}
          {s === 'frag' && (
            <>
              <Slider label="عدد الأجزاء" value={n} min={2} max={5} onChange={setN} />
              <label className="text-sm font-semibold">
                الجزء التالف
                <select className="inp mt-1" value={lost} onChange={e => setLost(Number(e.target.value))}>
                  <option value={-1}>لا يوجد</option>
                  {Array.from({ length: n }, (_, i) => (
                    <option key={i} value={i}>
                      Fragment {i}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
      )}
      <Runner key={JSON.stringify([s, pas, b1, b2, on, t, n, lost])} sim={sim} />
      <Edu>الأزمنة قيم مفترضة لإيضاح الترتيب، ولا تمثل جهازًا معينًا.</Edu>
    </div>
  )
}
