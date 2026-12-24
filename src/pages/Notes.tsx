import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Download, Pencil, Plus, Trash2 } from 'lucide-react'
import { Card, Empty, Modal, Page, Seg, bidi, download, fmtDate } from '../components/ui'
import type { Note } from '../data/types'
import { norm } from '../lib/search'
import { setState, toggleMark, uid, useStore } from '../lib/store'

export default function Notes() {
  const [p, set] = useSearchParams(),
    tab = p.get('t') === 'fav' ? 'fav' : 'notes',
    notes = useStore(s => s.notes),
    marks = useStore(s => s.marks),
    [q, setQ] = useState(''),
    [ed, setEd] = useState<Note | null>(null),
    t = norm(q).trim()
  const nl = notes.filter(n => norm(n.title + ' ' + n.text).includes(t)).sort((a, b) => b.t - a.t),
    ml = marks.filter(m => norm(m.title + ' ' + m.kind).includes(t))
  return (
    <Page
      title="الملاحظات والمفضلة"
      sub="محفوظة في هذا المتصفح فقط."
      actions={
        <>
          <button
            className="btn"
            onClick={() => setEd({ id: uid(), ref: `free:${uid()}`, title: '', to: '/notes', text: '', t: Date.now() })}
          >
            <Plus size={17} />
            ملاحظة جديدة
          </button>
          {notes.length > 0 && (
            <button
              className="btn"
              onClick={() =>
                download(
                  'wifi-notes.md',
                  notes.map(n => `## ${n.title || 'ملاحظة'}\n\n${n.text}\n`).join('\n'),
                  'text/markdown',
                )
              }
            >
              <Download size={17} />
              تصدير الملاحظات
            </button>
          )}
        </>
      }
    >
      <div className="mb-5 flex flex-wrap gap-3">
        <Seg
          label="القسم"
          value={tab}
          onChange={x => set(x === 'fav' ? { t: 'fav' } : {}, { replace: true })}
          items={[
            { id: 'notes', label: `الملاحظات (${notes.length})` },
            { id: 'fav', label: `المفضلة (${marks.length})` },
          ]}
        />
        <input
          className="inp max-w-xs"
          aria-label="بحث"
          placeholder="ابحث هنا"
          value={q}
          onChange={e => setQ(e.target.value)}
        />
      </div>
      {tab === 'notes' ? (
        !nl.length ? (
          <Empty title={q ? 'لا نتائج' : 'لا توجد ملاحظات بعد'}>
            اكتب ملاحظة من صفحة أي درس أو شريحة، أو أنشئ واحدة هنا.
          </Empty>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {nl.map(n => (
              <Card key={n.id}>
                <div className="flex items-start gap-1">
                  <div className="flex-1">
                    <h2 className="text-base">
                      {n.to === '/notes' ? (
                        bidi(n.title || 'ملاحظة')
                      ) : (
                        <Link className="hover:underline" to={n.to}>
                          {bidi(n.title)}
                        </Link>
                      )}
                    </h2>
                    <p className="text-sm text-muted">{bidi(fmtDate(n.t))}</p>
                  </div>
                  <button className="btn btn-g btn-i" aria-label="تعديل" onClick={() => setEd(n)}>
                    <Pencil size={16} />
                  </button>
                  <button
                    className="btn btn-g btn-i"
                    aria-label="حذف"
                    onClick={() => {
                      if (confirm('حذف هذه الملاحظة؟')) setState(s => ({ notes: s.notes.filter(x => x.id !== n.id) }))
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <p dir="auto" className="mt-2 whitespace-pre-line">
                  {n.text}
                </p>
              </Card>
            ))}
          </div>
        )
      ) : !ml.length ? (
        <Empty title={q ? 'لا نتائج' : 'لا توجد عناصر مفضلة بعد'}>
          اضغط النجمة في أي درس أو مصطلح أو سؤال أو شريحة.
        </Empty>
      ) : (
        <ul className="card divide-y divide-line">
          {ml.map(m => (
            <li key={m.ref} className="flex items-center gap-3 px-4 py-2">
              <span className="tag w-16 justify-center">{m.kind}</span>
              <Link className="min-w-0 flex-1 truncate font-semibold hover:underline" to={m.to}>
                {bidi(m.title)}
              </Link>
              <button className="btn btn-g btn-i" aria-label="إزالة من المفضلة" onClick={() => toggleMark(m)}>
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {ed && <Edit n={ed} close={() => setEd(null)} />}
    </Page>
  )
}
function Edit({ n, close }: { n: Note; close: () => void }) {
  const [title, setT] = useState(n.title),
    [text, setX] = useState(n.text)
  return (
    <Modal title="ملاحظة" onClose={close}>
      <form
        className="space-y-3"
        onSubmit={e => {
          e.preventDefault()
          const x = { ...n, title: title.trim() || 'ملاحظة', text, t: Date.now() }
          setState(s => ({
            notes: s.notes.some(k => k.id === n.id) ? s.notes.map(k => (k.id === n.id ? x : k)) : [x, ...s.notes],
          }))
          close()
        }}
      >
        <label className="block">
          <span className="text-sm font-bold">العنوان</span>
          <input className="inp" value={title} disabled={n.to !== '/notes'} onChange={e => setT(e.target.value)} />
        </label>
        <label className="block">
          <span className="text-sm font-bold">النص</span>
          <textarea autoFocus className="inp min-h-40" value={text} onChange={e => setX(e.target.value)} />
        </label>
        <button className="btn btn-p" disabled={!text.trim()}>
          حفظ
        </button>
      </form>
    </Modal>
  )
}
