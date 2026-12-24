import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Send, Trash2 } from 'lucide-react'
import { CopyBtn, Page, Rich, Src, Table, bidi } from '../components/ui'
import Diagram from '../components/Diagram'
import { Practice } from '../components/Question'
import { COMPARISONS } from '../data/comparisons'
import { questionById } from '../data/questions'
import { MODES, answer, type Mode } from '../lib/tutor'
import { getState, setState, useStore, type ChatMsg } from '../lib/store'

const TRY = [
  'اشرح SNR من الصفر',
  'قارن بين ACI وCCI',
  'احسب SNR إذا كان RSSI = -54 dBm والضوضاء -90 dBm',
  'اشرح الشريحة 21 من Frames',
  'اختبرني في القوانين',
  'راجع مستواي',
]
export default function Tutor() {
  const chat = useStore(s => s.chat),
    [mode, setMode] = useState<Mode>('auto'),
    [q, setQ] = useState(''),
    end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (chat.length) end.current?.scrollIntoView({ block: 'start' })
  }, [chat.length])
  const send = (text: string) => {
    const t = text.trim()
    if (!t) return
    const r = answer(t, mode, getState()),
      now = Date.now()
    setState(s => ({
      chat: [...s.chat, { role: 'user' as const, text: t, t: now }, { role: 'wifi' as const, t: now + 1, ...r }].slice(
        -120,
      ),
    }))
    setQ('')
  }
  const M = MODES.find(m => m.id === mode)!
  return (
    <Page
      title="المعلم WIFI"
      sub="يبحث في محتوى المقرر ويركّب الإجابة منه مع مصدرها. يعمل محليًا دون ذكاء اصطناعي توليدي، فلا يجيب خارج المقرر."
      actions={
        chat.length > 0 && (
          <button
            className="btn btn-g"
            onClick={() => {
              if (confirm('حذف سجل المحادثة؟')) setState(() => ({ chat: [] }))
            }}
          >
            <Trash2 size={17} />
            حذف المحادثة
          </button>
        )
      }
    >
      <div className="mx-auto max-w-3xl">
        {!chat.length && (
          <div className="mb-6">
            <p className="mb-3 font-bold">جرّب أحد هذه الطلبات</p>
            <div className="flex flex-wrap gap-2">
              {TRY.map(t => (
                <button key={t} className="btn" onClick={() => send(t)}>
                  <span>{bidi(t)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="space-y-5 pb-6" role="log" aria-label="المحادثة">
          {chat.map((m, i) => (
            <div key={i} ref={i === chat.length - 2 ? end : undefined} className="scroll-mt-20">
              <Msg m={m} />
            </div>
          ))}
        </div>
        <form
          className="sticky bottom-0 border-t border-line bg-bg py-3"
          onSubmit={e => {
            e.preventDefault()
            send(q)
          }}
        >
          <div className="flex gap-2">
            <select
              aria-label="طريقة الإجابة"
              className="inp !w-36 shrink-0 sm:!w-44"
              value={mode}
              onChange={e => setMode(e.target.value as Mode)}
            >
              {MODES.map(x => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
            <input
              aria-label="سؤالك"
              className="inp"
              dir={q ? 'auto' : 'rtl'}
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder={M.hint}
              maxLength={400}
            />
            <button className="btn btn-p btn-i shrink-0" aria-label="إرسال" disabled={!q.trim()}>
              <Send size={18} className="rotate-180" />
            </button>
          </div>
        </form>
      </div>
    </Page>
  )
}
function Msg({ m }: { m: ChatMsg }) {
  if (m.role === 'user')
    return (
      <p dir="auto" className="ms-auto w-fit max-w-[85%] rounded-2xl bg-blue/20 px-4 py-2.5">
        {m.text}
      </p>
    )
  const c = m.cmp && COMPARISONS.find(x => x.id === m.cmp),
    q = m.q && questionById[m.q]
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-card p-5">
      <div className="space-y-1.5">
        {m.text.split('\n').map((l, i) => (
          <p
            key={i}
            dir={/[\u0600-\u06ff]/.test(l) ? 'rtl' : 'ltr'}
            className={/[\u0600-\u06ff]/.test(l) ? '' : 'font-en text-left'}
          >
            <Rich>{l}</Rich>
          </p>
        ))}
      </div>
      {c && <Table t={{ head: ['وجه المقارنة', ...c.items], rows: c.rows }} />}
      {m.dia && <Diagram id={m.dia} />}
      {q && (
        <div className="rounded-xl border border-line p-4">
          <Practice q={q} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        {m.src && <Src s={m.src} />}
        {m.links?.map(l => (
          <Link key={l.to} className="text-sm font-bold text-bluet hover:underline" to={l.to}>
            {l.label}
          </Link>
        ))}
        <span className="ms-auto" />
        <CopyBtn text={m.text.replace(/[*$]/g, '')} />
      </div>
    </div>
  )
}
