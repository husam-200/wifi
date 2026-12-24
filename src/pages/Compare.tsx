import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Card, CopyBtn, KindTag, Note, Page, Src, Star2, Table, bidi } from '../components/ui'
import { COMPARISONS } from '../data/comparisons'
import { norm } from '../lib/search'

export default function Compare() {
  const [p, set] = useSearchParams(),
    [q, setQ] = useState(''),
    [hide, setHide] = useState(false)
  const list = COMPARISONS.filter(c =>
      norm([c.title, ...c.items, ...c.rows.flat()].join(' ')).includes(norm(q).trim()),
    ),
    c = COMPARISONS.find(x => x.id === p.get('c')) ?? list[0] ?? COMPARISONS[0]
  return (
    <Page title="المقارنات" sub={`${COMPARISONS.length} مقارنة لأكثر المفاهيم التباسًا.`}>
      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="max-lg:order-2">
          <input
            className="inp mb-3"
            aria-label="البحث في المقارنات"
            placeholder="ابحث في المقارنات"
            value={q}
            onChange={e => setQ(e.target.value)}
          />
          <ul className="card max-h-[70dvh] overflow-y-auto">
            {list.map(x => (
              <li key={x.id} className="border-b border-line last:border-0">
                <button
                  aria-current={x.id === c.id ? 'true' : undefined}
                  onClick={() => {
                    set({ c: x.id }, { replace: true })
                    setHide(false)
                    if (innerWidth < 1024) scrollTo(0, 0)
                  }}
                  className={`w-full px-4 py-2.5 text-start text-[.92rem] hover:bg-card2 ${x.id === c.id ? 'bg-blue/15 font-bold' : ''}`}
                >
                  <bdi>{x.title}</bdi>
                </button>
              </li>
            ))}
            {!list.length && <li className="p-4 text-muted">لا نتائج.</li>}
          </ul>
        </div>
        <Card className="min-w-0 self-start">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <h2 className="min-w-0 flex-1 basis-64 text-xl">
              <bdi>{c.title}</bdi>
            </h2>
            <button className="btn" aria-pressed={hide} onClick={() => setHide(!hide)}>
              {hide ? 'أظهر الخلايا' : 'اختبر نفسك'}
            </button>
            <Star2 m={{ ref: `cmp:${c.id}`, title: c.title, to: `/compare?c=${c.id}`, kind: 'مقارنة' }} />
            <CopyBtn text={[['', ...c.items], ...c.rows].map(r => r.join('\t')).join('\n')} />
          </div>
          {hide ? (
            <Quiz key={c.id} rows={c.rows} items={c.items} />
          ) : (
            <Table t={{ head: ['وجه المقارنة', ...c.items], rows: c.rows }} />
          )}
          <div className="mt-4 space-y-3">
            <Note tone="ok">
              <b>للاختبار: </b>
              {bidi(c.exam)}
            </Note>
            {c.extra && (
              <Note>
                <KindTag k="extra" /> {bidi(c.extra)}
              </Note>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <Src s={c.src} />
              <Link className="font-bold text-bluet hover:underline" to={`/lesson/${c.lesson}`}>
                افتح الدرس
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </Page>
  )
}
function Quiz({ rows, items }: { rows: string[][]; items: string[] }) {
  const [o, setO] = useState<Record<string, boolean>>({})
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="tbl">
        <thead>
          <tr>
            <th>وجه المقارنة</th>
            {items.map(i => (
              <th key={i}>{bidi(i)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <th>{bidi(r[0])}</th>
              {r.slice(1).map((c, j) => (
                <td key={j}>
                  {o[`${i}-${j}`] ? (
                    bidi(c)
                  ) : (
                    <button className="btn w-full" onClick={() => setO({ ...o, [`${i}-${j}`]: true })}>
                      أظهر
                    </button>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
