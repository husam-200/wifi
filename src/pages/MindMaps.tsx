import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, ZoomIn, ZoomOut } from 'lucide-react'
import { Card, CopyBtn, Page, Seg, bidi, download } from '../components/ui'
import { FULL_MAP, MINDMAPS, mindToText } from '../data/mindmaps'
import { termById } from '../data/glossary'
import { lessonById } from '../data/lessons'
import type { MindNode } from '../data/types'

const COL = [290, 270, 290, 270, 230],
  H = 44,
  HUE = ['var(--text)', 'var(--blue)', 'var(--cyan)', 'var(--ok)', 'var(--warn)']
interface Pos {
  n: MindNode
  x: number
  y: number
  d: number
  parent?: Pos
}
function layout(root: MindNode, open: Set<string>) {
  const out: Pos[] = []
  let row = 0
  const w = (n: MindNode, d: number, parent?: Pos): Pos => {
    const p: Pos = { n, d, x: 12 + COL.slice(0, d).reduce((a, b) => a + b, 0), y: 0, parent }
    out.push(p)
    const kids = open.has(n.id) ? (n.children ?? []).map(c => w(c, d + 1, p)) : []
    p.y = kids.length ? (kids[0].y + kids[kids.length - 1].y) / 2 : 26 + row++ * H
    return p
  }
  w(root, 0)
  return {
    out,
    h: Math.max(1, row) * H + 20,
    w: 12 + COL.slice(0, Math.max(...out.map(p => p.d)) + 1).reduce((a, b) => a + b, 0),
  }
}
const ids = (n: MindNode, d: number): string[] =>
  d < 0 ? [] : [n.id, ...(n.children ?? []).flatMap(c => ids(c, d - 1))]
export default function MindMaps() {
  const [m, setM] = useState('all'),
    root = m === 'all' ? FULL_MAP : MINDMAPS.find(x => x.id === m)!,
    [open, setOpen] = useState(() => new Set(ids(FULL_MAP, 1))),
    [sel, setSel] = useState<MindNode>(root),
    [z, setZ] = useState(1),
    svg = useRef<SVGSVGElement>(null)
  const L = useMemo(() => layout(root, open), [root, open]),
    pick = (id: string) => {
      const r = id === 'all' ? FULL_MAP : MINDMAPS.find(x => x.id === id)!
      setM(id)
      setOpen(new Set(ids(r, id === 'all' ? 1 : 1)))
      setSel(r)
    }
  const click = (n: MindNode) => {
    setSel(n)
    if (n.children?.length)
      setOpen(o => {
        const s = new Set(o)
        if (s.has(n.id)) s.delete(n.id)
        else s.add(n.id)
        return s
      })
  }
  const save = () => {
    const cs = getComputedStyle(document.documentElement),
      c = svg.current!.cloneNode(true) as SVGSVGElement
    c.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    c.setAttribute('width', String(L.w))
    c.setAttribute('height', String(L.h))
    c.setAttribute('font-family', 'sans-serif')
    download(
      `wifi-map-${m}.svg`,
      c.outerHTML.replace(/var\((--[\w-]+)\)/g, (_, v) => cs.getPropertyValue(v).trim()),
      'image/svg+xml',
    )
  }
  const t = sel.term ? termById[sel.term] : null,
    l = sel.lesson ? lessonById[sel.lesson] : null
  return (
    <Page
      title="الخرائط الذهنية"
      sub="اضغط على عقدة لتوسيعها. الدروس والمصطلحات تعرض تعريفها ورابطها."
      actions={
        <Seg
          label="الخريطة"
          value={m}
          onChange={pick}
          items={[{ id: 'all', label: 'المقرر كاملًا' }, ...MINDMAPS.map(x => ({ id: x.id, label: x.label }))]}
        />
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button className="btn" onClick={() => setOpen(new Set(ids(root, 9)))}>
          توسيع الكل
        </button>
        <button className="btn" onClick={() => setOpen(new Set([root.id]))}>
          طي الكل
        </button>
        <button className="btn btn-i" aria-label="تصغير" disabled={z <= 0.5} onClick={() => setZ(z - 0.1)}>
          <ZoomOut size={17} />
        </button>
        <button className="btn btn-i" aria-label="تكبير" disabled={z >= 1.5} onClick={() => setZ(z + 0.1)}>
          <ZoomIn size={17} />
        </button>
        <span className="ms-auto" />
        <CopyBtn text={mindToText(root)} label="نسخ كنص" />
        <button className="btn" onClick={save}>
          <Download size={17} />
          تنزيل SVG
        </button>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div
          dir="ltr"
          className="max-h-[72dvh] overflow-auto rounded-xl border border-line bg-bg2"
          tabIndex={0}
          aria-label="الخريطة"
        >
          <svg ref={svg} direction="ltr" viewBox={`0 0 ${L.w} ${L.h}`} width={L.w * z} height={L.h * z}>
            {L.out.map(
              p =>
                p.parent && (
                  <path
                    key={'e' + p.n.id}
                    d={`M${p.parent.x + COL[p.parent.d] - 50} ${p.parent.y}C${p.x - 22} ${p.parent.y} ${p.x - 28} ${p.y} ${p.x} ${p.y}`}
                    fill="none"
                    stroke={HUE[p.d]}
                    strokeOpacity={0.55}
                    strokeWidth={1.8}
                  />
                ),
            )}
            {L.out.map(p => {
              const w = COL[p.d] - 50,
                more = !!p.n.children?.length,
                max = Math.floor((w - 24) / 6.9),
                t = p.n.label.length > max ? p.n.label.slice(0, max - 1) + '…' : p.n.label
              return (
                <g
                  key={p.n.id}
                  role="button"
                  tabIndex={0}
                  aria-expanded={more ? open.has(p.n.id) : undefined}
                  aria-label={p.n.label}
                  style={{ cursor: 'pointer' }}
                  onClick={() => click(p.n)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      click(p.n)
                    }
                  }}
                >
                  <title>{p.n.label}</title>
                  <rect
                    x={p.x}
                    y={p.y - 17}
                    width={w}
                    height={34}
                    rx={9}
                    fill={sel.id === p.n.id ? 'var(--card2)' : 'var(--card)'}
                    stroke={HUE[p.d]}
                    strokeWidth={sel.id === p.n.id ? 2.6 : 1.4}
                  />
                  <text x={p.x + 11} y={p.y + 5} fontSize={12.5} fontWeight={p.d < 3 ? 700 : 500} fill="var(--text)">
                    {t}
                  </text>
                  {more && (
                    <text x={p.x + w - 9} y={p.y + 5} fontSize={14} fontWeight={700} textAnchor="end" fill={HUE[p.d]}>
                      {open.has(p.n.id) ? '−' : '+'}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
        </div>
        <Card className="self-start">
          <h2>
            <bdi>{sel.label}</bdi>
          </h2>
          {sel.ar && <p className="text-muted">{bidi(sel.ar)}</p>}
          {t && (
            <>
              <p dir="ltr" className="font-en mt-3 text-left text-[.93rem]">
                {t.def}
              </p>
              <p className="mt-2">{bidi(t.simple)}</p>
              <Link className="btn mt-4" to={`/library?t=${t.id}`}>
                افتح المصطلح
              </Link>
            </>
          )}
          {l && (
            <>
              <p className="mt-3">{bidi(l.summary.replace(/[*$]/g, ''))}</p>
              <Link className="btn btn-p mt-4" to={`/lesson/${l.id}`}>
                افتح الدرس
              </Link>
            </>
          )}
          {!t && !l && <p className="mt-3 text-sm text-muted">{sel.children?.length} فروع.</p>}
        </Card>
      </div>
    </Page>
  )
}
