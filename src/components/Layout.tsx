import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  AudioWaveform,
  BarChart3,
  BookOpen,
  Bot,
  Calculator,
  ClipboardList,
  Columns3,
  FileQuestion,
  GraduationCap,
  House,
  Layers,
  Library,
  Map as MapIcon,
  Menu,
  Microscope,
  Moon,
  NotebookPen,
  PanelRightClose,
  PanelRightOpen,
  Presentation,
  Route,
  Search,
  Settings,
  Sun,
  Timer,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react'
import { DOCS, KIND_LABEL, search } from '../lib/search'
import { dayKey, setSettings, setState, storageError, useStore } from '../lib/store'
import { LESSONS, lessonById } from '../data/lessons'
import { courseById } from '../data/courses'
import type { CourseId } from '../data/types'
import { Bar, bidi } from './ui'

export const NAV: { group: string; items: [string, string, LucideIcon][] }[] = [
  {
    group: 'الدراسة',
    items: [
      ['/', 'لوحة التحكم', House],
      ['/path', 'مسار التعلم', Route],
      ['/slides', 'المحاضرات الأصلية', Presentation],
      ['/library', 'المكتبة والمصطلحات', Library],
      ['/compare', 'المقارنات', Columns3],
      ['/formulas', 'القوانين والحاسبات', Calculator],
    ],
  },
  {
    group: 'المختبر',
    items: [
      ['/lab', 'مختبر RF والمحاكيات', AudioWaveform],
      ['/analyzer', 'محلل الإطارات', Microscope],
    ],
  },
  {
    group: 'المراجعة',
    items: [
      ['/mindmaps', 'الخرائط الذهنية', MapIcon],
      ['/flashcards', 'بطاقات المراجعة', Layers],
      ['/bank', 'بنك الأسئلة', FileQuestion],
      ['/exams', 'الاختبارات', Timer],
      ['/final', 'الاختبار النهائي', GraduationCap],
      ['/assignments', 'التكليفات', ClipboardList],
      ['/tutor', 'المعلم WIFI', Bot],
    ],
  },
  {
    group: 'حسابي',
    items: [
      ['/notes', 'الملاحظات والمفضلة', NotebookPen],
      ['/progress', 'تقدمي', BarChart3],
      ['/settings', 'الإعدادات', Settings],
    ],
  },
]
const LABS: Record<string, string> = {
  signal: 'الموجة',
  domains: 'الزمن والتردد',
  interference: 'التداخل',
  snr: 'القوة والجودة',
  propagation: 'انتشار الموجات',
  coverage: 'التغطية',
  channels: 'تخطيط القنوات',
  topology: 'الطوبولوجيا',
  protocols: 'البروتوكولات',
}

function crumbs(path: string): { label: string; to?: string }[] {
  const p = path.split('/').filter(Boolean)
  if (!p.length) return [{ label: 'لوحة التحكم' }]
  if (p[0] === 'lesson') {
    const l = lessonById[p[1]]
    return [
      { label: 'مسار التعلم', to: '/path' },
      ...(l ? [{ label: courseById[l.course].titleAr, to: `/path?c=${l.course}` }, { label: l.titleAr }] : []),
    ]
  }
  const nav = NAV.flatMap(g => g.items).find(i => i[0] === `/${p[0]}`)
  const base = nav ? [{ label: nav[1], to: nav[0] }] : [{ label: 'صفحة غير موجودة' }]
  if (p[0] === 'slides' && p[1]) return [...base, { label: courseById[p[1] as CourseId]?.titleEn ?? '' }]
  if (p[0] === 'lab' && p[1]) return [...base, { label: LABS[p[1]] ?? '' }]
  if (p[0] === 'exams' && p[1]) return [...base, { label: p[1] === 'run' ? 'الاختبار الجاري' : 'النتيجة' }]
  return base
}

function SearchBox({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const nav = useNavigate()
  const ref = useRef<HTMLDialogElement>(null)
  const res = useMemo(() => search(q, { limit: 24 }), [q])
  useEffect(() => {
    ref.current!.showModal()
  }, [])
  useEffect(() => {
    document.getElementById(`sr-${i}`)?.scrollIntoView({ block: 'nearest' })
  }, [i])
  const go = (to: string) => {
    onClose()
    nav(to)
  }
  return (
    <dialog
      ref={ref}
      aria-label="البحث في المقرر"
      onCancel={e => {
        e.preventDefault()
        onClose()
      }}
      onClick={e => {
        if (e.target === ref.current) onClose()
      }}
      className="card mx-auto mt-[8dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-hidden p-0 text-text backdrop:bg-black/60"
    >
      <div className="flex items-center gap-2 border-b border-line px-4">
        <Search size={19} className="shrink-0 text-muted" aria-hidden />
        <input
          autoFocus
          role="combobox"
          aria-expanded={res.length > 0}
          aria-controls="sr"
          aria-activedescendant={res.length ? `sr-${i}` : undefined}
          aria-label="كلمة البحث"
          value={q}
          onChange={e => {
            setQ(e.target.value)
            setI(0)
          }}
          placeholder="مصطلح أو اختصار بالعربية أو الإنجليزية"
          className="h-14 min-w-0 flex-1 bg-transparent outline-none"
          onKeyDown={e => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setI(x => Math.min(res.length - 1, x + 1))
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              setI(x => Math.max(0, x - 1))
            }
            if (e.key === 'Enter' && res[i]) go(res[i].doc.to)
          }}
        />
        <button className="btn btn-g btn-i" aria-label="إغلاق البحث" onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      <div className="max-h-[60dvh] overflow-y-auto p-2">
        {!q.trim() ? (
          <p className="p-4 text-muted">
            يشمل البحث {DOCS.length} عنصرًا: الدروس والمصطلحات ونصوص الشرائح والقوانين والأسئلة. جرّب <bdi>SNR</bdi> أو
            «تجوال».
          </p>
        ) : !res.length ? (
          <p className="p-4 text-muted" role="status">
            لا نتائج لـ «{q}». جرّب الاختصار الإنجليزي أو كلمة واحدة.
          </p>
        ) : (
          <ul id="sr" role="listbox" aria-label="النتائج">
            {res.map(({ doc }, k) => (
              <li
                key={doc.kind + doc.id}
                id={`sr-${k}`}
                role="option"
                aria-selected={k === i}
                onMouseMove={() => setI(k)}
                onClick={() => go(doc.to)}
                className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${k === i ? 'bg-card2' : ''}`}
              >
                <span className="tag w-16 shrink-0 justify-center">{KIND_LABEL[doc.kind]}</span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{bidi(doc.title)}</span>
                  <span className="block truncate text-sm text-muted">{bidi(doc.sub)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  )
}

export default function Layout() {
  const st = useStore(s => s.settings),
    done = useStore(s => s.done),
    active = useStore(s => s.active)
  useStore(s => s)
  const [open, setOpen] = useState(false),
    [find, setFind] = useState(false),
    [user, setUser] = useState(false)
  const loc = useLocation()
  const main = useRef<HTMLElement>(null)
  const pct = Math.round((LESSONS.filter(l => done[l.id]).length / LESSONS.length) * 100)
  const cr = crumbs(loc.pathname)

  useEffect(() => {
    const r = document.documentElement
    r.dataset.theme = st.theme
    r.style.setProperty('--fs', String(st.fontScale))
    r.classList.toggle('no-motion', !st.motion)
    document
      .querySelector('meta[name=theme-color]')
      ?.setAttribute('content', st.theme === 'dark' ? '#080D18' : '#F3F6FB')
  }, [st.theme, st.fontScale, st.motion])
  useEffect(() => {
    setOpen(false)
    setUser(false)
    if (!loc.pathname.startsWith('/lesson/')) window.scrollTo(0, 0)
  }, [loc.pathname])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setFind(true)
      }
      if (e.key === 'Escape') {
        setOpen(false)
        setUser(false)
      }
    }
    window.addEventListener('keydown', k)
    // Study time counts only while the tab is visible.
    const t = setInterval(() => {
      if (document.visibilityState === 'visible')
        setState(s => ({ time: { ...s.time, [dayKey()]: (s.time[dayKey()] ?? 0) + 30 } }))
    }, 30000)
    return () => {
      window.removeEventListener('keydown', k)
      clearInterval(t)
    }
  }, [])
  const mini = st.collapsed && !open
  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        onClick={e => {
          e.preventDefault()
          main.current?.focus()
        }}
        className="btn btn-p absolute start-3 top-2 z-50 -translate-y-20 focus:translate-y-0"
      >
        تخطَّ إلى المحتوى
      </a>
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}
      <aside
        aria-label="القائمة الجانبية"
        className={`fixed inset-y-0 start-0 z-40 flex w-[262px] flex-col border-e border-line bg-bg2 lg:sticky lg:top-0 lg:h-dvh ${open ? '' : 'max-lg:hidden'} ${mini ? 'lg:w-[68px]' : ''}`}
      >
        <div className="flex h-16 shrink-0 items-center gap-2.5 px-4">
          <img src="./favicon.svg" alt="" width={36} height={36} />
          {!mini && (
            <Link to="/" className="font-en text-lg font-bold" dir="ltr">
              WIFI Academy
            </Link>
          )}
          <button
            className="btn btn-g btn-i ms-auto lg:hidden"
            aria-label="إغلاق القائمة"
            onClick={() => setOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {NAV.map(g => (
            <div key={g.group} className="mt-3">
              {!mini && <p className="px-3 pb-1 text-xs font-semibold text-muted">{g.group}</p>}
              {g.items.map(([to, label, I]) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  title={mini ? label : undefined}
                  aria-label={label}
                  className={({ isActive }) =>
                    `mb-0.5 flex min-h-10 items-center gap-3 rounded-lg px-3 text-[.92rem] ${mini ? 'justify-center' : ''} ${isActive || (to === '/path' && loc.pathname.startsWith('/lesson')) ? 'bg-blue/15 font-bold text-bluet' : 'text-muted hover:bg-card2 hover:text-text'}`
                  }
                >
                  <I size={19} className="shrink-0" aria-hidden />
                  {!mini && label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <button
          className="btn btn-g m-2 max-lg:hidden"
          aria-label={mini ? 'توسيع القائمة' : 'طي القائمة'}
          onClick={() => setSettings({ collapsed: !st.collapsed })}
        >
          {mini ? (
            <PanelRightOpen size={19} />
          ) : (
            <>
              <PanelRightClose size={19} />
              طي القائمة
            </>
          )}
        </button>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-line bg-bg px-3 md:px-6">
          <button
            className="btn btn-g btn-i lg:hidden"
            aria-label="فتح القائمة"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Menu size={21} />
          </button>
          <nav aria-label="مسار الصفحة" className="min-w-0 flex-1">
            <ol className="flex items-center gap-1.5 overflow-hidden whitespace-nowrap text-sm">
              {cr.map((c, i) => (
                <li
                  key={i}
                  className={`flex min-w-0 items-center gap-1.5 ${i < cr.length - 1 ? 'shrink-0 text-muted max-md:hidden' : 'font-bold'}`}
                >
                  {i > 0 && (
                    <span aria-hidden className="text-muted max-md:hidden">
                      ‹
                    </span>
                  )}
                  {c.to && i < cr.length - 1 ? (
                    <Link className="hover:text-text" to={c.to}>
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current={i === cr.length - 1 ? 'page' : undefined} className="truncate">
                      {c.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
          {active && loc.pathname !== '/exams/run' && (
            <Link to="/exams/run" className="btn !text-warnt max-sm:hidden">
              <Timer size={17} />
              اختبار لم يكتمل
            </Link>
          )}
          <button
            className="btn max-md:btn-i md:w-52 md:justify-start md:font-normal md:!text-muted"
            aria-label="البحث في المقرر"
            onClick={() => setFind(true)}
          >
            <Search size={18} />
            <span className="max-md:hidden">ابحث في المقرر</span>
          </button>
          <Link
            to="/progress"
            className="flex w-24 items-center gap-2 px-1 text-sm max-md:hidden"
            aria-label={`نسبة إكمال الدروس ${pct}%`}
          >
            <span className="flex-1">
              <Bar v={pct} label="نسبة إكمال الدروس" />
            </span>
            <bdi className="font-mono text-xs">{pct}%</bdi>
          </Link>
          <button
            className="btn btn-g btn-i"
            aria-label={st.theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}
            onClick={() => setSettings({ theme: st.theme === 'dark' ? 'light' : 'dark' })}
          >
            {st.theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <div className="relative">
            <button
              className="btn btn-g btn-i"
              aria-label="قائمة الطالب"
              aria-expanded={user}
              onClick={() => setUser(!user)}
            >
              <UserRound size={20} />
            </button>
            {user && (
              <>
                <div className="fixed inset-0" onClick={() => setUser(false)} />
                <div className="card absolute end-0 top-12 w-60 p-2 shadow-xl">
                  <p className="px-3 pt-1 font-bold">{st.name || 'طالب'}</p>
                  <p className="px-3 pb-2 text-sm text-muted">
                    أكملت {LESSONS.filter(l => done[l.id]).length} من {LESSONS.length} درسًا
                  </p>
                  {(
                    [
                      ['/progress', 'تقدمي', BarChart3],
                      ['/notes', 'الملاحظات والمفضلة', NotebookPen],
                      ['/settings', 'الإعدادات', Settings],
                      ['/path', 'مسار التعلم', BookOpen],
                    ] as const
                  ).map(([to, l, I]) => (
                    <Link
                      key={to}
                      to={to}
                      className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-muted hover:bg-card2 hover:text-text"
                    >
                      <I size={17} />
                      {l}
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        </header>
        {storageError && (
          <p role="alert" className="bg-err/15 px-6 py-2 text-sm text-errt">
            {storageError}
          </p>
        )}
        <main id="main" ref={main} tabIndex={-1} className="flex-1 outline-none">
          <Outlet />
        </main>
      </div>
      {find && <SearchBox onClose={() => setFind(false)} />}
    </div>
  )
}
