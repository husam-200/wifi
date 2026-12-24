import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronDown, ChevronLeft, FileUp, Zap } from 'lucide-react'
import { Card, CopyBtn, Note, Page, Seg, SlideImg, Src, bidi } from '../components/ui'
import { SAMPLES, dissect, parseCapture, parseHex, type Field, type Frame } from '../lib/frames'

const EXPL: Record<string, string> = {
  fc: 'أول بايتين في كل إطار. يحددان نوع الإطار واتجاهه وحالته.',
  version: 'إصدار البروتوكول. القيمة الشائعة 0.',
  type: 'النوع: 00 إدارة، 01 تحكم، 10 بيانات.',
  subtype: 'النوع الفرعي. لا معنى له دون Type.',
  tods: 'الإطار متجه إلى نظام التوزيع. مع From DS يحدد معاني العناوين.',
  fromds: 'الإطار خارج من نظام التوزيع.',
  morefrag: 'توجد أجزاء أخرى من الإطار نفسه.',
  retry: 'هذا الإطار إعادة إرسال. كثرتها علامة على مشكلة في الوسط.',
  pwr: 'تخبر المحطة AP أنها ستدخل وضع توفير الطاقة.',
  moredata: 'تخبر AP المحطة النائمة بوجود بيانات مخزنة.',
  protected: 'الجسم مشفر. لا يحدد هذا البت نوع التشفير وحده.',
  order: 'وجود HT Control أو ترتيب صارم.',
  duration: 'المدة المتبقية من التبادل بعد هذا الإطار بالميكروثانية. تضبط المحطات الأخرى NAV منها.',
  addr1: 'المستقبل المباشر على الوسط (RA). موجود في كل الإطارات.',
  addr2: 'المرسل المباشر على الوسط (TA).',
  addr3: 'معناه يتغير: BSSID أو DA أو SA بحسب To DS وFrom DS.',
  addr4: 'يظهر فقط عندما To DS = 1 وFrom DS = 1.',
  seq: 'رقم التسلسل ورقم الجزء. يفيد في كشف التكرار وإعادة التجميع.',
  fragno: 'رقم الجزء، 4 بت.',
  seqno: 'رقم الإطار، 12 بت.',
  qos: 'أولوية الحركة وسياسة الإقرار. يظهر في QoS Data فقط.',
  tid: 'معرّف الحركة، ويقابله صنف أولوية.',
  ackpolicy: 'هل يُقر الإطار مباشرة أم ضمن Block Ack؟',
  ht: 'حقل اختياري لمزايا 802.11n وما بعده.',
  body: 'محتوى الإطار. يختلف بحسب النوع والنوع الفرعي.',
  fcs: 'مجموع تحقق CRC32 على الترويسة والجسم. يكشف التلف غير المقصود، وليس تشفيرًا ولا حماية من التلاعب المتعمد.',
  fixed: 'حقول بمواضع وأطوال ثابتة.',
  tagged: 'قائمة عناصر: رقم، طول، قيمة.',
  timestamp: 'عداد AP بالميكروثانية لمزامنة المحطات.',
  interval: 'الفترة بين Beacon وآخر. 1 TU = 1024 µs.',
  cap: 'بتات تعلن قدرات الشبكة ومتطلباتها.',
  cap0: 'المرسل نقطة وصول في بنية تحتية.',
  cap4: 'التشفير مطلوب. لا يثبت أن الشبكة تستخدم WEP.',
  tag0: 'اسم الشبكة. الطول 0 يعني اسمًا مخفيًا في Beacon أو Wildcard في Probe Request.',
  ssid: 'اسم الشبكة حتى 32 أوكتت.',
  tag1: 'المعدلات المدعومة. (B) معدل أساسي إلزامي.',
  tag3: 'رقم القناة الحالية.',
  tag5: 'خريطة الحركة المخزنة للمحطات النائمة، وعداد DTIM.',
  tag7: 'رمز الدولة وحدود القنوات والقدرة.',
  tag11: 'عدد المحطات واستخدام القناة.',
  tag42: 'معلومات توافق 802.11g مع 802.11b.',
  tag45: 'قدرات 802.11n.',
  tag48: 'إعدادات الأمان: خوارزميات التشفير وطريقة إدارة المفاتيح.',
  group: 'تشفير Broadcast وMulticast.',
  pairwise: 'تشفير Unicast.',
  akm: 'طريقة المصادقة: PSK لكلمة مرور مشتركة، و802.1X للمؤسسات.',
  tag50: 'بقية المعدلات التي لم يتسع لها العنصر الأول.',
  tag61: 'القناة الأساسية وموضع القناة الثانوية.',
  tag191: 'قدرات 802.11ac.',
  tag192: 'عرض قناة 802.11ac والقناة المركزية.',
  tag221: 'عنصر خاص بشركة مصنعة يحدده OUI.',
  wmm: 'أولويات الجودة: أربعة أصناف للحركة.',
  ac: 'صنف وصول: AIFSN وCW أصغر يعنيان أولوية أعلى.',
  authalg: 'خوارزمية المصادقة. Open System (0) لا تعني شبكة بلا كلمة مرور.',
  authseq: 'رقم الخطوة: 1 طلب، 2 رد.',
  status: 'نتيجة الطلب. 0 نجاح.',
  listen: 'كم Beacon قد تنام المحطة قبل الاستيقاظ.',
  aid: 'رقم تمنحه AP لكل محطة مرتبطة.',
  reason: 'سبب قطع الارتباط.',
  encrypted: 'بيانات محمية لا تُفسر دون المفتاح.',
}
const flat = (f: Field[]): Field[] => f.flatMap(x => [x, ...flat(x.children ?? [])])
const find = (f: Frame, k: string) => flat(f.fields).find(x => x.key === k)
interface Row {
  id: string
  title: string
  frame: Frame
  s?: (typeof SAMPLES)[number]
}
const ROWS: Row[] = SAMPLES.map(s => ({ id: s.id, title: s.title, frame: dissect(s.bytes), s }))

export default function Analyzer() {
  const [p, set] = useSearchParams(),
    [tab, setTab] = useState<'samples' | 'own'>('samples'),
    [own, setOwn] = useState<Row[]>([]),
    [sel, setSel] = useState(''),
    [type, setType] = useState(''),
    [flip, setFlip] = useState(p.get('tamper') === '1' ? 1 : 0),
    [hexIn, setHex] = useState(''),
    [err, setErr] = useState(''),
    [info, setInfo] = useState('')
  const rows = (tab === 'samples' ? ROWS : own).filter(r => !type || String(r.frame.type) === type),
    id = tab === 'samples' ? (p.get('f') ?? (p.get('tamper') ? 'auth' : 'beacon')) : sel,
    row = rows.find(r => r.id === id) ?? rows[0]
  const pick = (x: string) => {
    setFlip(0)
    if (tab === 'samples') set({ f: x }, { replace: true })
    else setSel(x)
  }
  const paste = () => {
    try {
      const f = dissect(parseHex(hexIn))
      const r = { id: `h${own.length}`, title: f.name, frame: f }
      setOwn([...own, r])
      setSel(r.id)
      setErr('')
      setInfo(f.fcs === 'absent' ? 'لم يُعثر على FCS صحيح في آخر 4 بايت، فعوملت البايتات كإطار بلا FCS.' : '')
    } catch (e) {
      setErr((e as Error).message)
    }
  }
  const file = async (f?: File) => {
    if (!f) return
    if (f.size > 20e6) return setErr('الحد الأقصى 20 MB.')
    try {
      const r = parseCapture(await f.arrayBuffer())
      setOwn(r.frames.map((x, i) => ({ id: `p${i}`, title: x.name, frame: x })))
      setSel('p0')
      setErr(r.frames.length ? '' : 'لم يمكن تفسير أي إطار في الملف.')
      setInfo(
        `قُرئ ${r.frames.length} إطارًا من ${r.total}${r.skipped ? `، وتعذر تفسير ${r.skipped}` : ''}. يُعالج الملف داخل متصفحك ولا يُرفع.`,
      )
    } catch (e) {
      setErr((e as Error).message)
      setInfo('')
    }
  }
  return (
    <Page title="محلل الإطارات" sub="كل حقل مرتبط ببايتاته الفعلية. اختر حقلًا من الشجرة أو من Hex.">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Seg
          label="المصدر"
          value={tab}
          onChange={t => {
            setTab(t)
            setFlip(0)
          }}
          items={[
            { id: 'samples', label: 'عينات المقرر' },
            { id: 'own', label: 'إطاراتي (Hex أو pcap)' },
          ]}
        />
        <select
          aria-label="تصفية بحسب النوع"
          className="inp !w-auto"
          value={type}
          onChange={e => setType(e.target.value)}
        >
          <option value="">كل الأنواع</option>
          <option value="0">Management</option>
          <option value="1">Control</option>
          <option value="2">Data</option>
        </select>
      </div>
      {tab === 'own' && (
        <Card className="mb-4 space-y-3">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold" htmlFor="hx">
                الصق بايتات الإطار
              </label>
              <textarea
                id="hx"
                dir="ltr"
                className="inp min-h-24 font-mono text-sm"
                value={hexIn}
                onChange={e => setHex(e.target.value)}
                placeholder="d4 00 00 00 ..."
              />
              <button className="btn mt-2" disabled={!hexIn.trim()} onClick={paste}>
                حلل
              </button>
            </div>
            <div>
              <p className="mb-1 font-bold">أو افتح ملف التقاط</p>
              <p className="mb-3 text-sm text-muted">
                يُقبل <bdi>pcap</bdi> و<bdi>pcapng</bdi> بإطارات <bdi>802.11</bdi> خام (<bdi>Monitor Mode</bdi>).
                الالتقاط العادي يعرض رؤوس <bdi>Ethernet</bdi> فقط.
              </p>
              <label className="btn cursor-pointer">
                <FileUp size={17} />
                اختر ملفًا
                <input
                  type="file"
                  accept=".pcap,.pcapng,.cap"
                  className="sr-only"
                  onChange={e => {
                    void file(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
              </label>
            </div>
          </div>
          {err && <Note tone="err">{bidi(err)}</Note>}
          {info && <Note>{bidi(info)}</Note>}
        </Card>
      )}
      {!!rows.length && (
        <div
          className="mb-4 max-h-72 overflow-auto rounded-xl border border-line bg-card"
          tabIndex={0}
          aria-label="قائمة الإطارات"
        >
          <table className="tbl !text-[.84rem]" dir="ltr">
            <thead className="sticky top-0">
              <tr>
                {['No.', 'Source / TA', 'Destination / RA', 'Type', 'Length', 'Info', ''].map((h, i) => (
                  <th key={i} className="!text-left">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr
                  key={r.id}
                  onClick={() => pick(r.id)}
                  className={`cursor-pointer whitespace-nowrap ${row?.id === r.id ? 'bg-blue/20' : 'hover:bg-card2'}`}
                >
                  <td className="font-mono">{i + 1}</td>
                  <td className="font-mono">{r.frame.sa ?? r.frame.ta ?? '—'}</td>
                  <td className="font-mono">{r.frame.da ?? r.frame.ra ?? '—'}</td>
                  <td className="!text-left">
                    <button className="font-semibold hover:underline" aria-pressed={row?.id === r.id}>
                      {r.title}
                    </button>
                  </td>
                  <td className="font-mono">{r.frame.bytes.length}</td>
                  <td className="!text-left">{r.frame.info}</td>
                  <td>
                    {r.s && (
                      <span className={`tag ${r.s.origin === 'lecture' ? '!bg-blue/15 !text-bluet' : ''}`} dir="rtl">
                        {r.s.origin === 'lecture' ? `من الشريحة ${r.s.slide}` : 'مصطنعة تعليمية'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {row ? (
        <View key={row.id} row={row} flip={flip} setFlip={setFlip} />
      ) : (
        tab === 'own' && <p className="text-muted">لا توجد إطارات بعد.</p>
      )}
    </Page>
  )
}
function View({ row, flip, setFlip }: { row: Row; flip: number; setFlip: (n: number) => void }) {
  const damaged = useMemo(() => {
      if (!flip) return null
      const b = Uint8Array.from(row.frame.bytes)
      b[Math.min(26, b.length - 6)] ^= 1 << (flip % 8)
      return dissect(b, 'present')
    }, [flip, row]),
    f = damaged ?? row.frame
  const [open, setOpen] = useState<Set<string>>(new Set(['0', '1', '4', '5', '6', '7'])),
    [sel, setSel] = useState<{ p: string; f: Field }>({ p: '0.0', f: f.fields[0].children![0] }),
    hexBox = useRef<HTMLDivElement>(null)
  const list = useMemo(() => {
    const o: { p: string; f: Field }[] = []
    const w = (a: Field[], p: string) =>
      a.forEach((x, i) => {
        const k = p ? `${p}.${i}` : `${i}`
        o.push({ p: k, f: x })
        if (x.children) w(x.children, k)
      })
    w(f.fields, '')
    return o
  }, [f])
  const cur = list.find(x => x.p === sel.p)?.f ?? sel.f
  const choose = (x: { p: string; f: Field }) => {
    setSel(x)
    setOpen(o => {
      const n = new Set(o),
        a = x.p.split('.')
      for (let i = 1; i < a.length; i++) n.add(a.slice(0, i).join('.'))
      return n
    })
  }
  const byByte = (i: number) => {
    const c = list
      .filter(x => i >= x.f.start && i < x.f.start + x.f.len)
      .sort((a, b) => a.f.len - b.f.len || b.p.length - a.p.length)
    if (c[0]) choose(c[0])
  }
  // The MAC header is drawn field by field; the body and FCS stay single blocks.
  const blocks = f.fields.flatMap((x, i) =>
    x.key === 'header' ? x.children!.map((c, j) => ({ p: `${i}.${j}`, f: c })) : [{ p: `${i}`, f: x }],
  )
  const inBlock = (p: string) => sel.p === p || sel.p.startsWith(`${p}.`)
  const beacon = f.type === 0 && (f.subtype === 8 || f.subtype === 5) && !f.protectedFrame
  const tree = (fs: Field[], p: string, d: number): React.ReactNode => (
    <ul role="group">
      {fs.map((x, i) => {
        const k = p ? `${p}.${i}` : `${i}`,
          o = open.has(k)
        return (
          <li key={k}>
            <div
              className={`flex items-start gap-1 rounded-md ${sel.p === k ? 'bg-blue/20' : 'hover:bg-card2'}`}
              style={{ paddingLeft: d * 16 }}
            >
              {x.children?.length ? (
                <button
                  aria-label={o ? 'طي' : 'توسيع'}
                  aria-expanded={o}
                  className="p-1.5 text-muted"
                  onClick={() =>
                    setOpen(s => {
                      const n = new Set(s)
                      if (o) n.delete(k)
                      else n.add(k)
                      return n
                    })
                  }
                >
                  {o ? <ChevronDown size={14} /> : <ChevronLeft size={14} className="rotate-180" />}
                </button>
              ) : (
                <span className="w-[26px] shrink-0" />
              )}
              <button className="flex-1 py-1 text-left" onClick={() => choose({ p: k, f: x })}>
                {x.bits && <span className="me-2 text-cyant">{x.bits}</span>}
                <b>{x.label}:</b> {x.value}
              </button>
            </div>
            {o && x.children && tree(x.children, k, d + 1)}
          </li>
        )
      })}
    </ul>
  )
  return (
    <div className="space-y-4">
      {row.s && (
        <Note tone={row.s.origin === 'lecture' ? 'info' : 'warn'}>
          {bidi(row.s.note)}
          {row.s.slide && (
            <span className="ms-2">
              <Src s={{ course: 'frames', slides: [row.s.slide] }} />
            </span>
          )}
        </Note>
      )}
      <Card>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="flex-1 text-lg">
            <bdi>{f.name}</bdi>{' '}
            <span className="text-sm text-muted">
              <bdi>
                {f.typeName}, {f.bytes.length} bytes
              </bdi>
            </span>
          </h2>
          <span
            className={`tag ${f.fcs === 'good' ? '!bg-ok/15 !text-okt' : f.fcs === 'bad' ? '!bg-err/15 !text-errt' : ''}`}
          >
            <bdi>FCS {f.fcs}</bdi>
          </span>
          {row.frame.fcs === 'good' && (
            <button className="btn" onClick={() => setFlip(flip ? 0 : 1 + Math.floor(Math.random() * 7))}>
              <Zap size={16} />
              {flip ? 'أصلح الإطار' : 'أتلف بتًا واحدًا'}
            </button>
          )}
        </div>
        <div dir="ltr" className="flex gap-1 overflow-x-auto pb-1" role="group" aria-label="بنية الإطار">
          {blocks.map(({ p, f: x }) => (
            <button
              key={p}
              onClick={() => choose({ p, f: x })}
              aria-pressed={inBlock(p)}
              style={{ flexGrow: Math.min(6, x.len), minWidth: 74 }}
              className={`rounded-lg border-2 px-2 py-2 text-center text-xs font-bold ${inBlock(p) ? 'border-cyan bg-cyan/20' : x.presence === 'mandatory' ? 'border-ok/50 bg-ok/10' : x.presence === 'optional' ? 'border-line2 bg-card2' : 'border-warn/50 bg-warn/10'}`}
            >
              {x.label}
              <span className="block font-mono font-normal text-muted">{x.len} B</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">الأخضر يظهر في كل إطار، والبرتقالي بحسب النوع، والرمادي اختياري.</p>
        {f.fcs === 'bad' && (
          <Note tone="err">
            تغير بت واحد فلم تعد قيمة <bdi>CRC32</bdi> المحسوبة تطابق <bdi>FCS</bdi>. يهمل المستقبل الإطار ولا يرسل{' '}
            <bdi>ACK</bdi>. المهاجم المتعمد يستطيع إعادة حساب <bdi>CRC</bdi>، لذلك ليس <bdi>FCS</bdi> حماية أمنية.
          </Note>
        )}
      </Card>
      <Card className="border-cyan/40" aria-live="polite">
        <p className="font-bold">
          <bdi>{cur.label}</bdi>
        </p>
        <p dir="ltr" className="text-left font-mono text-sm break-all">
          {cur.value}
        </p>
        <p className="mt-1">{bidi(EXPL[cur.key] ?? cur.info ?? 'حقل فرعي ضمن العنصر الأعلى منه.')}</p>
        {EXPL[cur.key] && cur.info && <p className="text-sm text-muted">{bidi(cur.info)}</p>}
        <p className="mt-1 text-sm text-muted">
          <bdi>
            offset {cur.start}, length {cur.len}
          </bdi>
        </p>
      </Card>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="!p-3">
          <h3 className="mb-2 px-2">شجرة الحقول</h3>
          <div dir="ltr" className="max-h-[520px] overflow-auto font-mono text-[.8rem]">
            {tree(f.fields, '', 0)}
          </div>
        </Card>
        <Card className="!p-3">
          <div className="mb-2 flex items-center justify-between px-2">
            <h3>
              البايتات <bdi>Hex</bdi>
            </h3>
            <CopyBtn text={[...f.bytes].map(b => b.toString(16).padStart(2, '0')).join(' ')} label="نسخ" />
          </div>
          <div ref={hexBox} dir="ltr" className="max-h-[520px] overflow-auto font-mono text-[.78rem] leading-6">
            {Array.from({ length: Math.ceil(f.bytes.length / 16) }, (_, r) => (
              <div key={r} className="flex whitespace-nowrap">
                <span className="me-3 text-muted">{(r * 16).toString(16).padStart(4, '0')}</span>
                <span className="me-3 inline-flex min-w-[29em] shrink-0">
                  {[...f.bytes.slice(r * 16, r * 16 + 16)].map((b, i) => {
                    const k = r * 16 + i,
                      on = k >= cur.start && k < cur.start + cur.len,
                      ch = b !== row.frame.bytes[k]
                    return (
                      <span
                        key={k}
                        title={`offset ${k}`}
                        onClick={() => byByte(k)}
                        className={`cursor-pointer px-[.25em] ${ch ? 'bg-err text-white' : on ? 'bg-cyan/35 text-text' : 'hover:bg-card2'} ${i === 7 ? 'me-[.6em]' : ''}`}
                      >
                        {b.toString(16).padStart(2, '0')}
                      </span>
                    )
                  })}
                </span>
                <span className="text-muted">
                  {[...f.bytes.slice(r * 16, r * 16 + 16)].map((b, i) => {
                    const k = r * 16 + i,
                      on = k >= cur.start && k < cur.start + cur.len
                    return (
                      <span key={k} className={on ? 'bg-cyan/35 text-text' : ''}>
                        {b > 31 && b < 127 ? String.fromCharCode(b) : '.'}
                      </span>
                    )
                  })}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      {beacon && <BeaconInfo f={f} />}
      {row.s?.slide && (
        <details className="card p-4">
          <summary className="font-bold">قارن باللقطة الأصلية في الشريحة {row.s.slide}</summary>
          <div className="mt-3">
            <SlideImg c="frames" n={row.s.slide} />
          </div>
        </details>
      )}
    </div>
  )
}
function BeaconInfo({ f }: { f: Frame }) {
  const g = (k: string) => find(f, k)?.value,
    ssid = g('ssid'),
    rsn = g('tag48'),
    priv = g('cap4')?.startsWith('Data'),
    items: [string, string, string][] = [
      [
        'SSID',
        ssid ?? 'مخفي (الطول 0)',
        ssid ? 'الاسم معلن.' : 'الإخفاء ليس حماية كافية؛ يظهر الاسم عند اتصال أي عميل.',
      ],
      ['BSSID', f.bssid ?? '', 'عنوان الـ BSS المرسل.'],
      ['Channel', g('channel') ?? g('primary') ?? 'غير معلن', 'من DS Parameter أو HT Information.'],
      ['Beacon Interval', g('interval') ?? '', '1 TU = 1024 µs'],
      ['Rates', [g('tag1'), g('tag50')].filter(Boolean).join(' + '), 'المعدلات الأساسية بعلامة (B).'],
      [
        'Security',
        rsn ? rsn : priv ? 'Privacy = 1 دون RSN' : 'مفتوحة: لا RSN ولا Privacy',
        rsn ? 'Group / Pairwise / AKM من عنصر RSN.' : 'بلا عنصر RSN لا يمكن الجزم بنوع الحماية.',
      ],
      ['Country', g('tag7') ?? 'غير معلن', 'قيود القنوات والقدرة بحسب الدولة.'],
      [
        'Generation',
        [g('tag45') && '802.11n (HT)', g('tag191') && '802.11ac (VHT)', !g('tag45') && '802.11a/b/g']
          .filter(Boolean)
          .join(' + '),
        'مستنتج من عناصر HT وVHT.',
      ],
      ['WMM', g('wmm') ? 'مدعوم' : 'غير معلن', 'أولويات الجودة.'],
      ['TIM', g('tag5') ?? 'لا يوجد', f.subtype === 5 ? 'لا يظهر TIM في Probe Response.' : 'يخص المحطات النائمة.'],
    ]
  return (
    <Card>
      <h3 className="mb-3 text-lg">
        قراءة <bdi>{f.name}</bdi>
      </h3>
      <dl className="grid gap-x-8 gap-y-3 md:grid-cols-2">
        {items.map(([k, v, n]) => (
          <div key={k} className="border-b border-line pb-2">
            <dt className="text-sm text-muted">
              <bdi>{k}</bdi>
            </dt>
            <dd className="font-semibold">{bidi(v)}</dd>
            <dd className="text-sm text-muted">{bidi(n)}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
