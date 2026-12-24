import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Card, CopyBtn, Empty, KindTag, Page, Src, Star2, bidi } from '../components/ui'
import { GLOSSARY, termById } from '../data/glossary'
import { COURSES } from '../data/courses'
import { lessonById } from '../data/lessons'
import { search } from '../lib/search'

export default function Library() {
  const [p, set] = useSearchParams(),
    q = p.get('q') ?? '',
    c = p.get('c') ?? '',
    cat = p.get('cat') ?? '',
    sel = termById[p.get('t') ?? '']
  const upd = (o: Record<string, string>) => {
    const n = new URLSearchParams(p)
    for (const [k, v] of Object.entries(o))
      if (v) n.set(k, v)
      else n.delete(k)
    set(n, { replace: true })
  }
  const cats = useMemo(
    () => [...new Set(GLOSSARY.filter(t => !c || lessonById[t.lesson].course === c).map(t => t.category))],
    [c],
  )
  const list = useMemo(() => {
    const base = q.trim()
      ? search(q, { kinds: ['term'], limit: 200 }).map(r => termById[r.doc.id])
      : [...GLOSSARY].sort((a, b) => (a.abbr ?? a.en).localeCompare(b.abbr ?? b.en, 'en'))
    return base.filter(t => (!c || lessonById[t.lesson].course === c) && (!cat || t.category === cat))
  }, [q, c, cat])
  const t = sel ?? list[0]
  return (
    <Page title="المكتبة والمصطلحات" sub={`${GLOSSARY.length} مصطلحًا بالعربية والإنجليزية، مرتبطة بالدروس والشرائح.`}>
      <div className="mb-5 grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
        <input
          className="inp"
          aria-label="البحث في المصطلحات"
          placeholder="ابحث بالاسم أو الاختصار"
          value={q}
          onChange={e => upd({ q: e.target.value, t: '' })}
        />
        <select
          aria-label="المحاضرة"
          className="inp"
          value={c}
          onChange={e => upd({ c: e.target.value, cat: '', t: '' })}
        >
          <option value="">كل المحاضرات</option>
          {COURSES.map(x => (
            <option key={x.id} value={x.id}>
              {x.titleEn}
            </option>
          ))}
        </select>
        <select aria-label="الموضوع" className="inp" value={cat} onChange={e => upd({ cat: e.target.value, t: '' })}>
          <option value="">كل الموضوعات</option>
          {cats.map(x => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      {!list.length && !sel ? (
        <Empty
          title="لا يوجد مصطلح مطابق"
          action={
            <button className="btn" onClick={() => set({}, { replace: true })}>
              مسح البحث
            </button>
          }
        >
          جرّب الاختصار الإنجليزي أو كلمة عربية واحدة.
        </Empty>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <ul
            className="card max-h-[70dvh] overflow-y-auto max-lg:order-2 lg:sticky lg:top-20 lg:self-start"
            aria-label="المصطلحات"
          >
            {list.map(x => (
              <li key={x.id} className="border-b border-line last:border-0">
                <button
                  aria-current={x.id === t.id ? 'true' : undefined}
                  onClick={() => {
                    upd({ t: x.id })
                    if (innerWidth < 1024) scrollTo(0, 0)
                  }}
                  className={`w-full px-4 py-2 text-start hover:bg-card2 ${x.id === t.id ? 'bg-blue/15' : ''}`}
                >
                  <bdi className="font-semibold">{x.abbr ?? x.en}</bdi>
                  <span className="block text-sm text-muted">{bidi(x.ar)}</span>
                </button>
              </li>
            ))}
          </ul>
          <Card className="self-start !p-6">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <h2 className="font-en text-2xl" dir="ltr" style={{ textAlign: 'right' }}>
                  {t.abbr ?? t.en}
                </h2>
                {t.abbr && (
                  <p className="font-en text-lg text-muted" dir="ltr" style={{ textAlign: 'right' }}>
                    {t.en}
                  </p>
                )}
                <p className="text-lg">{bidi(t.ar)}</p>
              </div>
              <Star2 m={{ ref: `term:${t.id}`, title: t.abbr ?? t.en, to: `/library?t=${t.id}`, kind: 'مصطلح' }} />
              <CopyBtn text={`${t.en}${t.abbr ? ` (${t.abbr})` : ''}: ${t.def}\n${t.ar}: ${t.simple}`} />
            </div>
            <div className="mt-5 max-w-[70ch] space-y-5">
              <div>
                <KindTag k={t.extra ? 'extra' : 'lecture'} />
                <p dir="ltr" lang="en" className="font-en mt-2 rounded-xl bg-blue/8 p-4 text-left">
                  {t.def}
                </p>
              </div>
              <div>
                <KindTag k="simple" />
                <p className="mt-1">{bidi(t.simple)}</p>
              </div>
              <div>
                <KindTag k="example" />
                <p className="mt-1">{bidi(t.example)}</p>
              </div>
              <div>
                <p className="mb-1.5 text-sm font-bold">مصطلحات مرتبطة</p>
                <div className="flex flex-wrap gap-2">
                  {t.related.map(r => (
                    <button key={r} className="btn" onClick={() => upd({ t: r })}>
                      <bdi>{termById[r].abbr ?? termById[r].en}</bdi>
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
                <Src s={t.src} />
                <Link className="font-bold text-bluet hover:underline" to={`/lesson/${t.lesson}`}>
                  الدرس: {bidi(lessonById[t.lesson].titleAr)}
                </Link>
              </div>
            </div>
          </Card>
        </div>
      )}
    </Page>
  )
}
