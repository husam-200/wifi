import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { RotateCw } from 'lucide-react'
import { Bar, Card, Empty, KindTag, Page, Rich, Src, Star2, bidi, num } from '../components/ui'
import { FLASHCARDS } from '../data/flashcards'
import { COURSES } from '../data/courses'
import type { CardLevel } from '../data/types'
import { LEVELS, dueText, schedule } from '../lib/srs'
import { getState, setState, useStore } from '../lib/store'

const NEW = 20
type St = 'due' | 'new' | 'all' | CardLevel
const pickCards = (c: string, topic: string, st: St, now = Date.now()) => {
  const s = getState().srs,
    base = FLASHCARDS.filter(x => (!c || x.course === c) && (!topic || x.topic === topic)),
    due = base.filter(x => s[x.id] && s[x.id].due <= now).sort((a, b) => s[a.id].due - s[b.id].due),
    fresh = base.filter(x => !s[x.id])
  return st === 'due'
    ? [...due, ...fresh.slice(0, Math.max(0, NEW - due.length))]
    : st === 'new'
      ? fresh.slice(0, NEW)
      : st === 'all'
        ? base
        : base.filter(x => s[x.id]?.level === st)
}
const COL: Record<CardLevel, string> = {
  again: 'text-errt',
  hard: 'text-warnt',
  medium: 'text-bluet',
  easy: 'text-cyant',
  mastered: 'text-okt',
}
export default function Flashcards() {
  const [p, set] = useSearchParams(),
    srs = useStore(s => s.srs),
    c = p.get('c') ?? '',
    topic = p.get('topic') ?? '',
    st = (p.get('s') ?? 'due') as St
  const upd = (o: Record<string, string>) => {
    const n = new URLSearchParams(p)
    for (const [k, v] of Object.entries(o))
      if (v) n.set(k, v)
      else n.delete(k)
    set(n, { replace: true })
  }
  const [round, setRound] = useState(0),
    now = Date.now(),
    topics = useMemo(() => [...new Set(FLASHCARDS.filter(x => !c || x.course === c).map(x => x.topic))], [c]),
    n = (l: CardLevel) => Object.values(srs).filter(x => x.level === l).length
  return (
    <Page title="بطاقات المراجعة" sub="اقرأ الوجه، أجب في ذهنك، اقلب البطاقة ثم قيّم نفسك. التقييم يحدد موعد عودتها.">
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <select aria-label="المحاضرة" className="inp" value={c} onChange={e => upd({ c: e.target.value, topic: '' })}>
          <option value="">كل المحاضرات</option>
          {COURSES.map(x => (
            <option key={x.id} value={x.id}>
              {x.titleEn}
            </option>
          ))}
        </select>
        <select aria-label="الموضوع" className="inp" value={topic} onChange={e => upd({ topic: e.target.value })}>
          <option value="">كل الموضوعات</option>
          {topics.map(t => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select aria-label="البطاقات المعروضة" className="inp" value={st} onChange={e => upd({ s: e.target.value })}>
          <option value="due">المستحقة ثم الجديدة</option>
          <option value="new">الجديدة فقط</option>
          <option value="all">كل البطاقات</option>
          {LEVELS.map(l => (
            <option key={l.id} value={l.id}>
              مستوى: {l.label}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
        <Session
          key={`${c}|${topic}|${st}|${round}`}
          c={c}
          topic={topic}
          st={st}
          again={() => setRound(round + 1)}
          all={() => upd({ s: 'all', c: '', topic: '' })}
        />
        <Card className="self-start">
          <h2 className="mb-3">حالة البطاقات</h2>
          <dl className="space-y-2">
            {[
              [
                'لم تُراجع بعد',
                FLASHCARDS.length - Object.keys(srs).filter(k => FLASHCARDS.some(f => f.id === k)).length,
                '',
              ],
              ['مستحقة الآن', Object.values(srs).filter(x => x.due <= now).length, 'text-warnt'],
              ...LEVELS.map(l => [l.label, n(l.id), COL[l.id]]),
            ].map(([k, v, x]) => (
              <div key={k as string} className="flex justify-between">
                <dt className={x as string}>{k}</dt>
                <dd className="font-mono font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </Page>
  )
}
function Session({
  c,
  topic,
  st,
  again,
  all,
}: {
  c: string
  topic: string
  st: St
  again: () => void
  all: () => void
}) {
  const [cards, setCards] = useState(() => pickCards(c, topic, st)),
    [i, setI] = useState(0),
    [flip, setFlip] = useState(false),
    [log, setLog] = useState<CardLevel[]>([]),
    card = cards[i],
    prev = card && getState().srs[card.id],
    seen = new Set(cards.slice(0, i + 1)).size
  const rate = useCallback(
    (l: CardLevel) => {
      if (!card) return
      setState(s => ({ srs: { ...s.srs, [card.id]: schedule(s.srs[card.id], l) } }))
      setLog(x => [...x, l])
      if (l === 'again') setCards(x => [...x, card])
      setI(x => x + 1)
      setFlip(false)
    },
    [card],
  )
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,select,textarea,dialog,a')) return
      if (e.key === ' ' || e.key === 'Enter') {
        if ((e.target as HTMLElement).closest('button')) return
        e.preventDefault()
        setFlip(x => !x)
      }
      if (flip && '12345'.includes(e.key)) rate(LEVELS[Number(e.key) - 1].id)
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [flip, rate])
  if (!cards.length)
    return (
      <Empty
        title="لا توجد بطاقات هنا الآن"
        action={
          <button className="btn btn-p" onClick={all}>
            اعرض كل البطاقات
          </button>
        }
      >
        لم يحن موعد أي بطاقة ضمن هذه التصفية.
      </Empty>
    )
  if (!card)
    return (
      <Empty
        title={`راجعت ${num(log.length, 'بطاقة واحدة', 'بطاقتين', 'بطاقات', 'بطاقة')}`}
        action={
          <button className="btn btn-p" onClick={again}>
            <RotateCw size={17} />
            جولة أخرى
          </button>
        }
      >
        عرفت {log.filter(x => x !== 'again').length} منها. البطاقات التي لم تعرفها تعود خلال 10 دقائق.
      </Empty>
    )
  return (
    <div className="min-w-0">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex-1">
          <Bar v={Math.round((i / cards.length) * 100)} label="تقدم الجولة" />
        </div>
        <span className="text-sm text-muted">
          <bdi>
            {i + 1} / {cards.length}
          </bdi>
        </span>
      </div>
      <Card className="flex min-h-[360px] flex-col !p-6">
        <div className="flex items-center gap-2">
          <span className="tag">{card.topic}</span>
          {prev && <span className={`tag ${COL[prev.level]}`}>{LEVELS.find(l => l.id === prev.level)!.label}</span>}
          <span className="ms-auto">
            <Star2
              m={{
                ref: `card:${card.id}`,
                title: card.front,
                to: card.id.startsWith('t-') ? `/library?t=${card.id.slice(2)}` : `/formulas?f=${card.id.slice(2)}`,
                kind: 'بطاقة',
              }}
            />
          </span>
        </div>
        {!flip ? (
          <button
            className="flex flex-1 flex-col items-center justify-center gap-2 text-center"
            onClick={() => setFlip(true)}
          >
            <span className="font-en text-3xl font-bold" dir="auto">
              {card.front}
            </span>
            <span className="text-muted">{card.sub}</span>
            <span className="btn mt-6">اقلب البطاقة</span>
          </button>
        ) : (
          <div className="pop flex-1 space-y-4 py-4" aria-live="polite">
            <p className="text-xl font-bold">
              <bdi>{card.front}</bdi> <span className="text-base font-normal text-muted">{bidi(card.back.ar)}</span>
            </p>
            <p dir="ltr" className="font-en rounded-xl bg-blue/8 p-4 text-left">
              <Rich>{card.back.def}</Rich>
            </p>
            <p>
              <KindTag k="simple" /> {bidi(card.back.simple)}
            </p>
            <p>
              <KindTag k="example" /> {bidi(card.back.example)}
            </p>
            <Src s={card.src} />
          </div>
        )}
        {flip && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {LEVELS.map((l, k) => {
              const x = schedule(prev, l.id)
              return (
                <button key={l.id} className="btn !h-auto flex-col !gap-0 !py-2" onClick={() => rate(l.id)}>
                  <span className={COL[l.id]}>{l.label}</span>
                  <span className="text-xs font-normal text-muted">{dueText(x)}</span>
                  <span className="sr-only">مفتاح {k + 1}</span>
                </button>
              )
            })}
          </div>
        )}
      </Card>
      <p className="mt-2 text-sm text-muted max-md:hidden">
        المسافة للقلب، والأرقام 1 إلى 5 للتقييم. رأيت {seen} بطاقة في هذه الجولة.
      </p>
    </div>
  )
}
