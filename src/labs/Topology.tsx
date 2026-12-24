import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Note, Seg, Slider, Table, bidi } from '../components/ui'
import { AP, Sta } from '../components/Diagram'
import { fmt, fspl } from '../lib/calc'
import { Controls, Edu, Lab, Read, motionOk, tx, usePlayer } from './kit'

interface Nd {
  id: string
  k: 'ap' | 'sta' | 'box'
  x: number
  y: number
  l: string
  s?: string
}
interface St {
  a: string
  b: string
  t: string
  h?: [string, string][]
  bad?: boolean
}
interface Scene {
  nodes: Nd[]
  links: [string, string, 'wired' | 'wifi'][]
  steps: St[]
  facts: [string, string][]
  note: string
}
const N = (id: string, k: Nd['k'], x: number, y: number, l: string, s?: string): Nd => ({ id, k, x, y, l, s })
const S: Record<string, Scene> = {
  bss: {
    nodes: [N('a', 'sta', 130, 190, 'STA-A'), N('ap', 'ap', 385, 80, 'AP', 'BSSID'), N('b', 'sta', 640, 190, 'STA-B')],
    links: [
      ['a', 'ap', 'wifi'],
      ['ap', 'b', 'wifi'],
    ],
    steps: [
      {
        a: 'a',
        b: 'ap',
        t: 'يريد STA-A مراسلة STA-B، فيرسل الإطار إلى AP أولًا. To DS = 1.',
        h: [
          ['RA', 'BSSID (AP)'],
          ['TA = SA', 'STA-A'],
          ['DA', 'STA-B'],
          ['To DS / From DS', '1 / 0'],
        ],
      },
      {
        a: 'ap',
        b: 'b',
        t: 'تعيد AP إرسال البيانات إلى STA-B. From DS = 1. الوسط شُغل مرتين.',
        h: [
          ['RA = DA', 'STA-B'],
          ['TA', 'BSSID (AP)'],
          ['SA', 'STA-A'],
          ['To DS / From DS', '0 / 1'],
        ],
      },
    ],
    facts: [
      ['المكونات', 'AP + STA + BSSID + SSID'],
      ['المسار', 'STA-A → AP → STA-B'],
    ],
    note: 'في Infrastructure BSS لا يرسل الجهازان مباشرة لبعضهما، كما في رسم الشريحة 19.',
  },
  ds: {
    nodes: [
      N('a', 'sta', 90, 150, 'STA', '192.168.10.20'),
      N('ap', 'ap', 270, 150, 'AP', 'SSID: Staff'),
      N('sw', 'box', 450, 150, 'Switch', 'VLAN 10'),
      N('srv', 'box', 660, 150, 'Server', '192.168.10.5'),
    ],
    links: [
      ['a', 'ap', 'wifi'],
      ['ap', 'sw', 'wired'],
      ['sw', 'srv', 'wired'],
    ],
    steps: [
      {
        a: 'a',
        b: 'ap',
        t: 'إطار 802.11 لاسلكي متجه إلى نظام التوزيع: To DS = 1.',
        h: [
          ['RA', 'BSSID'],
          ['TA = SA', 'STA'],
          ['DA', 'Server'],
        ],
      },
      {
        a: 'ap',
        b: 'sw',
        t: 'تعمل AP جسرًا: تحول الإطار إلى Ethernet وتضعه في VLAN 10.',
        h: [
          ['Src MAC', 'STA'],
          ['Dst MAC', 'Server'],
          ['802.1Q', 'VLAN 10'],
        ],
      },
      {
        a: 'sw',
        b: 'srv',
        t: 'يوصل المبدّل الإطار إلى المنفذ الصحيح.',
        h: [
          ['Src MAC', 'STA'],
          ['Dst MAC', 'Server'],
        ],
      },
      { a: 'srv', b: 'sw', t: 'رد الخادم يعود سلكيًا.' },
      { a: 'sw', b: 'ap', t: 'إلى AP عبر DS.' },
      {
        a: 'ap',
        b: 'a',
        t: 'إطار لاسلكي خارج من نظام التوزيع: From DS = 1.',
        h: [
          ['RA = DA', 'STA'],
          ['TA', 'BSSID'],
          ['SA', 'Server'],
        ],
      },
    ],
    facts: [
      ['DS', 'شبكة Ethernet السلكية الصاعدة'],
      ['الربط', 'SSID ↔ VLAN'],
    ],
    note: 'العناوين واسم Staff مثال توضيحي. VLAN 10 من رسم الشريحة 20.',
  },
  ibss: {
    nodes: [N('a', 'sta', 180, 150, 'STA-A', 'يعلن SSID'), N('b', 'sta', 590, 150, 'STA-B')],
    links: [['a', 'b', 'wifi']],
    steps: [
      { a: 'a', b: 'b', t: 'يتولى STA-A القيادة ويعلن اسم الشبكة ومعلماتها.' },
      {
        a: 'b',
        b: 'a',
        t: 'ينضم STA-B ويرسل مباشرة، دون نقطة وصول.',
        h: [
          ['RA = DA', 'STA-A'],
          ['TA = SA', 'STA-B'],
          ['Address 3', 'IBSS BSSID'],
          ['To DS / From DS', '0 / 0'],
        ],
      },
      { a: 'a', b: 'b', t: 'والرد مباشر أيضًا. لا يوجد DS، فلا إنترنت إلا بالمشاركة.' },
    ],
    facts: [
      ['AP', 'لا توجد'],
      ['DS', 'لا يوجد'],
    ],
    note: 'IBSS أو Ad-hoc: جهازان أو أكثر مباشرة.',
  },
  client: {
    nodes: [
      N('pc', 'sta', 90, 150, 'PC', '192.168.2.10'),
      N('r', 'box', 300, 150, 'Router (Client)', 'NAT'),
      N('ap', 'ap', 520, 150, 'Remote AP', '192.168.1.1'),
      N('i', 'box', 690, 150, 'Internet'),
    ],
    links: [
      ['pc', 'r', 'wired'],
      ['r', 'ap', 'wifi'],
      ['ap', 'i', 'wired'],
    ],
    steps: [
      {
        a: 'pc',
        b: 'r',
        t: 'يرسل الحاسوب عبر الكابل إلى بوابته، وهي الراوتر.',
        h: [
          ['Src IP', '192.168.2.10'],
          ['Dst IP', '203.0.113.5'],
        ],
      },
      {
        a: 'r',
        b: 'ap',
        t: 'يطبق الراوتر NAT ويرسل من واجهة WAN اللاسلكية. تغيّر عنوان المصدر.',
        h: [
          ['Src IP', '192.168.1.50 (NAT)'],
          ['Dst IP', '203.0.113.5'],
        ],
      },
      { a: 'ap', b: 'i', t: 'تمرره نقطة الوصول البعيدة نحو الإنترنت.' },
    ],
    facts: [
      ['واجهة الراديو', 'WAN'],
      ['Subnet', 'منفصلة عن الشبكة البعيدة'],
      ['NAT', 'نعم'],
      ['عملاء لاسلكيون', 'لا'],
    ],
    note: 'الراديو هنا عميل لنقطة بعيدة، فلا يخدم أجهزة لاسلكية.',
  },
  bridged: {
    nodes: [
      N('pc', 'sta', 90, 150, 'PC', '192.168.1.20'),
      N('r', 'box', 300, 150, 'Client Bridged', 'WAN unused'),
      N('ap', 'ap', 520, 150, 'Remote AP', '192.168.1.1'),
      N('i', 'box', 690, 150, 'Internet'),
    ],
    links: [
      ['pc', 'r', 'wired'],
      ['r', 'ap', 'wifi'],
      ['ap', 'i', 'wired'],
    ],
    steps: [
      {
        a: 'pc',
        b: 'r',
        t: 'الحاسوب في الشبكة البعيدة نفسها، وأخذ عنوانه من DHCP البعيد.',
        h: [
          ['Src IP', '192.168.1.20'],
          ['Dst IP', '203.0.113.5'],
        ],
      },
      {
        a: 'r',
        b: 'ap',
        t: 'يمرر الجسر الحزمة كما هي: لا NAT ولا تغيير عنوان IP.',
        h: [
          ['Src IP', '192.168.1.20'],
          ['Dst IP', '203.0.113.5'],
        ],
      },
      { a: 'ap', b: 'i', t: 'التوجيه وNAT يحدثان مرة واحدة عند الراوتر الأساسي.' },
    ],
    facts: [
      ['واجهة الراديو', 'جسر مع LAN'],
      ['Subnet', 'واحدة'],
      ['NAT', 'لا'],
      ['WAN', 'غير مستخدمة'],
    ],
    note: 'قارن عنوان المصدر في الخطوة الثانية بوضع Client.',
  },
  repeater: {
    nodes: [
      N('a', 'sta', 100, 150, 'STA'),
      N('r', 'ap', 385, 150, 'Repeater', 'same channel'),
      N('ap', 'ap', 670, 150, 'Main AP'),
    ],
    links: [
      ['a', 'r', 'wifi'],
      ['r', 'ap', 'wifi'],
    ],
    steps: [
      { a: 'a', b: 'r', t: 'الإرسال الأول: من الجهاز إلى المكرر.' },
      { a: 'r', b: 'ap', t: 'الإرسال الثاني للبيانات نفسها وعلى القناة نفسها. استُهلك Airtime مرتين.' },
      { a: 'ap', b: 'r', t: 'الرد: إرسال أول.' },
      { a: 'r', b: 'a', t: 'ثم إعادة إرسال ثانية نحو الجهاز.' },
    ],
    facts: [
      ['كابل', 'لا يوجد'],
      ['Throughput', 'ينخفض 50% على الأقل (نص الشريحة 28)'],
      ['العملاء', 'لاسلكيون'],
    ],
    note: 'نسبة 50% تخص الراديو الواحد والقناة الواحدة. الأجهزة متعددة الراديو قد تتجنب معظم الانخفاض.',
  },
  wds: {
    nodes: [
      N('la', 'box', 90, 150, 'LAN A'),
      N('a', 'ap', 270, 150, 'AP-1', 'WDS'),
      N('b', 'ap', 500, 150, 'AP-2', 'WDS'),
      N('lb', 'box', 680, 150, 'LAN B'),
    ],
    links: [
      ['la', 'a', 'wired'],
      ['a', 'b', 'wifi'],
      ['b', 'lb', 'wired'],
    ],
    steps: [
      { a: 'la', b: 'a', t: 'إطار Ethernet من المبنى الأول.' },
      {
        a: 'a',
        b: 'b',
        t: 'جسر لاسلكي بين نقطتي الوصول. يستخدم أربعة عناوين.',
        h: [
          ['RA', 'AP-2'],
          ['TA', 'AP-1'],
          ['DA', 'PC in LAN B'],
          ['SA', 'PC in LAN A'],
          ['To DS / From DS', '1 / 1'],
        ],
      },
      { a: 'b', b: 'lb', t: 'يخرج سلكيًا في المبنى الثاني.' },
    ],
    facts: [
      ['عملاء لاسلكيون', 'لا'],
      ['النوع', 'Point-to-Point'],
    ],
    note: 'الراديو مخصص للربط فقط.',
  },
  wdsap: {
    nodes: [
      N('s', 'sta', 90, 230, 'STA'),
      N('a', 'ap', 270, 130, 'AP-1', 'WDS+AP'),
      N('b', 'ap', 500, 130, 'AP-2', 'WDS+AP'),
      N('lb', 'box', 680, 130, 'LAN'),
      N('s2', 'sta', 600, 240, 'STA-2'),
    ],
    links: [
      ['s', 'a', 'wifi'],
      ['a', 'b', 'wifi'],
      ['b', 'lb', 'wired'],
      ['b', 's2', 'wifi'],
    ],
    steps: [
      { a: 's', b: 'a', t: 'تخدم AP-1 الأجهزة اللاسلكية مباشرة.' },
      { a: 'a', b: 'b', t: 'ثم تعيد إرسال الإطار إلى AP-2 بالراديو والقناة نفسيهما.' },
      { a: 'b', b: 'lb', t: 'ويصل إلى الشبكة السلكية.' },
    ],
    facts: [
      ['عملاء لاسلكيون', 'نعم'],
      ['اسم آخر', 'WDS Repeater'],
      ['Throughput', 'ينخفض لاشتراك الراديو'],
    ],
    note: 'الفرق عن WDS: يقبل اتصال المحطات.',
  },
  ptmp: {
    nodes: [
      N('c', 'ap', 385, 70, 'Central', 'PtMP'),
      N('a', 'ap', 130, 210, 'Site A'),
      N('b', 'ap', 385, 240, 'Site B'),
      N('d', 'ap', 640, 210, 'Site C'),
    ],
    links: [
      ['c', 'a', 'wifi'],
      ['c', 'b', 'wifi'],
      ['c', 'd', 'wifi'],
    ],
    steps: [
      { a: 'a', b: 'c', t: 'يرسل الموقع A إلى المركز.' },
      { a: 'c', b: 'd', t: 'يعيد المركز إرساله إلى الموقع C.' },
      { a: 'c', b: 'b', t: 'المواقع تتقاسم وقت الهواء مع المركز.' },
    ],
    facts: [
      ['PtP', 'موقعان'],
      ['PtMP', 'مركز وعدة مواقع'],
    ],
    note: 'كل المواقع تتصل عبر النقطة المركزية.',
  },
}
function SceneView({ id }: { id: string }) {
  const s = S[id],
    p = usePlayer(s.steps.length, 2400),
    st = s.steps[p.i],
    n = Object.fromEntries(s.nodes.map(x => [x.id, x])),
    A = n[st.a],
    B = n[st.b]
  const off = (x: number, y: number, a: Nd, b: Nd) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y)
    return [x + ((b.x - a.x) / d) * 34, y + ((b.y - a.y) / d) * 26]
  }
  const [x1, y1] = off(A.x, A.y, A, B),
    [x2, y2] = off(B.x, B.y, B, A)
  return (
    <div className="space-y-4">
      <div dir="ltr" className="overflow-x-auto rounded-xl border border-line bg-bg2">
        <svg
          key={`${p.i}`}
          viewBox="0 0 770 300"
          direction="ltr"
          role="img"
          aria-label={`${A.l} → ${B.l}`}
          className="block w-full min-w-[560px]"
        >
          {s.links.map(([a, b, k]) => (
            <line
              key={a + b}
              x1={n[a].x}
              y1={n[a].y}
              x2={n[b].x}
              y2={n[b].y}
              stroke={k === 'wired' ? 'var(--ok)' : 'var(--line2)'}
              strokeWidth={k === 'wired' ? 3 : 2}
              strokeDasharray={k === 'wired' ? undefined : '6 6'}
            />
          ))}
          <line
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="var(--cyan)"
            strokeWidth={5}
            strokeLinecap="round"
            opacity={0.8}
          />
          {s.nodes.map(x => (
            <g key={x.id}>
              {x.k === 'box' ? (
                <>
                  <rect
                    x={x.x - 62}
                    y={x.y - 24}
                    width={124}
                    height={48}
                    rx={8}
                    fill="var(--card2)"
                    stroke="var(--ok)"
                    strokeWidth={2}
                  />
                  <text
                    x={x.x}
                    y={x.y + (x.s ? -2 : 5)}
                    textAnchor="middle"
                    fontSize={13}
                    fontWeight={700}
                    fill="var(--text)"
                  >
                    {x.l}
                  </text>
                  {x.s && (
                    <text {...tx} fontSize={11.5} x={x.x} y={x.y + 15} textAnchor="middle">
                      {x.s}
                    </text>
                  )}
                </>
              ) : (
                <>
                  <circle cx={x.x} cy={x.y - 4} r={32} fill="var(--bg2)" />
                  {x.k === 'ap' ? <AP x={x.x} y={x.y} /> : <Sta x={x.x} y={x.y} />}
                  <text x={x.x} y={x.y + 44} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--text)">
                    {x.l}
                  </text>
                  {x.s && (
                    <text {...tx} x={x.x} y={x.y + 60} textAnchor="middle">
                      {x.s}
                    </text>
                  )}
                </>
              )}
            </g>
          ))}
          <g>
            <circle r={9} cx={motionOk() ? 0 : x2} cy={motionOk() ? 0 : y2} fill="var(--warn)">
              {motionOk() && (
                <animateMotion dur={`${1.3 / p.speed}s`} fill="freeze" begin="0s" path={`M${x1} ${y1}L${x2} ${y2}`} />
              )}
            </circle>
          </g>
        </svg>
      </div>
      <Controls p={p} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card p-4" aria-live="polite">
          <p className="font-bold" dir="ltr">
            {A.l} → {B.l}
          </p>
          <p className="mt-1">{bidi(st.t)}</p>
          {st.h && (
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm" dir="ltr">
              {st.h.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd className="font-mono">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="card p-4">
          <dl className="space-y-2 text-sm">
            {s.facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-muted">{bidi(k)}</dt>
                <dd className="font-semibold">{bidi(v)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm">{bidi(s.note)}</p>
        </div>
      </div>
      <Edu>
        الخط الأخضر المتصل سلكي، والمتقطع لاسلكي. عناوين <bdi>IP</bdi> أمثلة توضيحية.
      </Edu>
    </div>
  )
}

function Roaming() {
  const [x, setX] = useState(150),
    [th, setTh] = useState(-67),
    [hy, setHy] = useState(6),
    [cur, setCur] = useState<'A' | 'B' | null>('A'),
    [log, setLog] = useState<string[]>(['ارتبط الجهاز بـ AP-1'])
  const sig = (ax: number) => 14 - fspl(Math.max(1, Math.abs(x - ax) / 14 + 1), 5.2e9) * 1.15,
    a = sig(170),
    b = sig(600),
    mine = cur === 'A' ? a : b,
    other = cur === 'A' ? b : a
  useEffect(() => {
    if (cur && mine < th && other > mine + hy) {
      const to = cur === 'A' ? 'B' : 'A'
      setCur(to)
      setLog(l =>
        [
          `RSSI = ${fmt(mine, 2)} dBm أقل من العتبة، والنقطة الأخرى أفضل بـ ${fmt(other - mine, 2)} dB. إعادة ارتباط Reassociation مع AP-${to === 'A' ? 1 : 2}`,
          ...l,
        ].slice(0, 6),
      )
    }
  }, [cur, mine, other, th, hy])
  return (
    <Lab
      controls={
        <>
          <Slider
            label="موقع الجهاز"
            value={x}
            min={60}
            max={710}
            step={5}
            show={`${Math.round((x - 60) / 14)} m`}
            onChange={setX}
          />
          <Slider label="عتبة بدء التجوال" value={th} min={-80} max={-50} unit="dBm" onChange={setTh} />
          <Slider label="هامش الأفضلية" value={hy} min={0} max={15} unit="dB" onChange={setHy} />
        </>
      }
      foot={
        <>
          <Note>
            قرار التجوال يتخذه الجهاز عادة. ارفع العتبة وسينتقل مبكرًا، واخفضها إلى <bdi>−80</bdi> وسيبقى ملتصقًا بالنقطة
            البعيدة (<bdi>Sticky client</bdi>).
          </Note>
          <Edu>قيم الإشارة من نموذج مسافة تقديري. العتبة والهامش يختلفان بين الأجهزة، وليسا من المحاضرة.</Edu>
        </>
      }
    >
      <div className="overflow-hidden rounded-xl border border-line bg-bg2">
        <svg
          viewBox="0 0 770 280"
          direction="ltr"
          className="block w-full"
          role="img"
          aria-label="تجوال جهاز بين نقطتي وصول"
        >
          <path d="M170 60V26H600V60" fill="none" stroke="var(--ok)" strokeWidth={3} />
          <text {...tx} x={385} y={20} textAnchor="middle">
            Distribution System
          </text>
          {[
            [170, 'A', 'AP-1', '0025.9e45.24a0'],
            [600, 'B', 'AP-2', '0025.9e45.5619'],
          ].map(([ax, k, l, m]) => (
            <g key={k}>
              <ellipse
                cx={ax as number}
                cy={160}
                rx={245}
                ry={100}
                fill={k === cur ? 'var(--blue)' : 'var(--muted)'}
                fillOpacity={0.12}
                stroke={k === cur ? 'var(--blue)' : 'var(--line2)'}
              />
              <AP x={ax as number} y={90} c={k === cur ? 'var(--cyan)' : 'var(--muted)'} />
              <text x={ax as number} y={118} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--text)">
                {l}
              </text>
              <text {...tx} x={ax as number} y={134} textAnchor="middle">
                {m}
              </text>
            </g>
          ))}
          <line
            x1={x}
            y1={190}
            x2={cur === 'A' ? 170 : 600}
            y2={142}
            stroke="var(--cyan)"
            strokeWidth={3}
            strokeDasharray="6 5"
          />
          <Sta x={x} y={205} c="var(--warn)" label="STA" />
        </svg>
      </div>
      <Read
        items={[
          ['RSSI من AP-1', `${fmt(a, 2)} dBm`],
          ['RSSI من AP-2', `${fmt(b, 2)} dBm`],
          ['SSID', 'employee', 'text-okt'],
          ['BSSID الحالي', cur === 'A' ? '…24a0' : '…5619', 'text-cyant'],
        ]}
      />
      <ol className="card space-y-1 p-4 text-sm" aria-label="سجل التجوال" aria-live="polite">
        {log.map((l, i) => (
          <li key={log.length - i} className={i ? 'text-muted' : 'font-bold'}>
            {bidi(l)}
          </li>
        ))}
      </ol>
    </Lab>
  )
}

const MP: [number, number][] = [
  [110, 80],
  [300, 60],
  [490, 85],
  [150, 220],
  [360, 210],
  [570, 215],
]
const ME: [number, number][] = [
  [0, 1],
  [1, 2],
  [0, 3],
  [1, 4],
  [2, 5],
  [3, 4],
  [4, 5],
  [1, 3],
  [2, 4],
]
function Mesh() {
  const [dead, setDead] = useState<string[]>([]),
    [src, setSrc] = useState(0)
  const path = useMemo(() => {
    const up = (i: number) => !dead.includes(`n${i}`)
    if (!up(src) || !up(5)) return null
    const prev = new Map<number, number>([[src, -1]]),
      q = [src]
    while (q.length) {
      const c = q.shift()!
      if (c === 5) break
      for (const [a, b] of ME) {
        if (dead.includes(`l${a}-${b}`)) continue
        const o = a === c ? b : b === c ? a : -1
        if (o >= 0 && up(o) && !prev.has(o)) {
          prev.set(o, c)
          q.push(o)
        }
      }
    }
    if (!prev.has(5)) return null
    const p = [5]
    while (p[0] !== src) p.unshift(prev.get(p[0])!)
    return p
  }, [dead, src])
  const flip = (k: string) => setDead(d => (d.includes(k) ? d.filter(x => x !== k) : [...d, k])),
    on = (a: number, b: number) =>
      path?.some((p, i) => i > 0 && ((path[i - 1] === a && p === b) || (path[i - 1] === b && p === a)))
  const act = (k: string) => ({
    role: 'button',
    tabIndex: 0,
    style: { cursor: 'pointer' },
    onClick: () => flip(k),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        flip(k)
      }
    },
  })
  return (
    <Lab
      controls={
        <>
          <label className="block text-sm font-semibold">
            الجهاز متصل بـ
            <select className="inp mt-1" value={src} onChange={e => setSrc(Number(e.target.value))}>
              {[0, 1, 2, 3, 4].map(i => (
                <option key={i} value={i}>
                  AP{i + 1}
                </option>
              ))}
            </select>
          </label>
          <p className="text-sm text-muted">اضغط على نقطة أو وصلة لتعطيلها وراقب المسار البديل.</p>
          <button className="btn w-full" disabled={!dead.length} onClick={() => setDead([])}>
            إصلاح كل الأعطال
          </button>
        </>
      }
      foot={
        <>
          <Note>
            كل نقطة تعمل عميلًا وموجّهًا معًا. البدائل تزيد الاعتمادية، لكن كل قفزة إضافية تستهلك <bdi>Airtime</bdi> ما لم
            يوجد راديو مستقل للـ <bdi>Backhaul</bdi>.
          </Note>
          <Edu>المسار هنا أقل عدد قفزات. البروتوكولات الفعلية تراعي جودة الوصلات أيضًا.</Edu>
        </>
      }
    >
      <div dir="ltr" className="overflow-x-auto rounded-xl border border-line bg-bg2">
        <svg viewBox="0 0 770 290" direction="ltr" className="block w-full min-w-[520px]" aria-label="شبكة Mesh">
          {ME.map(([a, b]) => {
            const k = `l${a}-${b}`,
              d = dead.includes(k) || dead.includes(`n${a}`) || dead.includes(`n${b}`)
            return (
              <g key={k} {...act(k)} aria-label={`وصلة AP${a + 1} AP${b + 1}`} aria-pressed={dead.includes(k)}>
                <line x1={MP[a][0]} y1={MP[a][1]} x2={MP[b][0]} y2={MP[b][1]} stroke="transparent" strokeWidth={18} />
                <line
                  x1={MP[a][0]}
                  y1={MP[a][1]}
                  x2={MP[b][0]}
                  y2={MP[b][1]}
                  stroke={d ? 'var(--err)' : on(a, b) ? 'var(--cyan)' : 'var(--line2)'}
                  strokeWidth={on(a, b) ? 5 : 2}
                  strokeDasharray={d ? '3 8' : '7 5'}
                  opacity={d ? 0.5 : 1}
                />
              </g>
            )
          })}
          <line x1={590} y1={215} x2={670} y2={215} stroke="var(--ok)" strokeWidth={3} />
          <rect x={670} y={194} width={80} height={42} rx={7} fill="var(--card2)" stroke="var(--ok)" strokeWidth={2} />
          <text x={710} y={220} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--text)">
            LAN
          </text>
          {MP.map(([x, y], i) => (
            <g key={i} {...act(`n${i}`)} aria-label={`AP${i + 1}`} aria-pressed={dead.includes(`n${i}`)}>
              <circle cx={x} cy={y - 3} r={30} fill="var(--bg2)" />
              <AP
                x={x}
                y={y}
                label={`AP${i + 1}${i === 5 ? ' (Gateway)' : ''}`}
                c={dead.includes(`n${i}`) ? 'var(--err)' : path?.includes(i) ? 'var(--cyan)' : 'var(--muted)'}
              />
            </g>
          ))}
        </svg>
      </div>
      <Note tone={path ? 'ok' : 'err'}>
        {path ? (
          <>
            المسار: <bdi className="font-mono">{path.map(i => `AP${i + 1}`).join(' → ')} → LAN</bdi>. عدد القفزات
            اللاسلكية: {path.length - 1}.
          </>
        ) : (
          'لا يوجد مسار إلى الشبكة السلكية. أصلح نقطة أو وصلة.'
        )}
      </Note>
    </Lab>
  )
}
const TABS = [
  { id: 'bss', label: 'BSS' },
  { id: 'ds', label: 'DS' },
  { id: 'ibss', label: 'IBSS' },
  { id: 'roaming', label: 'ESS والتجوال' },
  { id: 'modes', label: 'أوضاع التشغيل' },
  { id: 'mesh', label: 'Mesh' },
]
const MODES = [
  { id: 'client', label: 'Client' },
  { id: 'bridged', label: 'Client Bridged' },
  { id: 'repeater', label: 'Repeater' },
  { id: 'wds', label: 'WDS (PtP)' },
  { id: 'wdsap', label: 'WDS+AP' },
  { id: 'ptmp', label: 'PtMP' },
]
export default function TopologyLab() {
  const [q, set] = useSearchParams(),
    t = TABS.some(x => x.id === q.get('t')) ? q.get('t')! : 'bss',
    m = MODES.some(x => x.id === q.get('m')) ? q.get('m')! : 'client'
  return (
    <div className="space-y-5">
      <Seg label="نوع الطوبولوجيا" items={TABS} value={t} onChange={x => set({ t: x }, { replace: true })} />
      {t === 'modes' && (
        <Seg label="وضع التشغيل" items={MODES} value={m} onChange={x => set({ t: 'modes', m: x }, { replace: true })} />
      )}
      {t === 'roaming' ? <Roaming /> : t === 'mesh' ? <Mesh /> : <SceneView key={t + m} id={t === 'modes' ? m : t} />}
      {t === 'modes' && (
        <Table
          t={{
            caption: 'ملخص الأوضاع',
            head: ['الوضع', 'عملاء لاسلكيون', 'NAT', 'Subnet', 'الربط'],
            rows: [
              ['Client', 'لا', 'نعم', 'منفصلة', 'Radio = WAN'],
              ['Client Bridged', 'لا', 'لا', 'واحدة', 'Radio + LAN'],
              ['Repeater', 'نعم', 'بحسب الإعداد', 'بحسب الإعداد', 'لاسلكي فقط'],
              ['Repeater Bridge', 'نعم', 'لا', 'واحدة', 'لاسلكي وسلكي'],
              ['WDS', 'لا', 'لا', 'واحدة', 'AP ↔ AP'],
              ['WDS+AP', 'نعم', 'لا', 'واحدة', 'AP ↔ AP + STA'],
            ],
          }}
        />
      )}
    </div>
  )
}
