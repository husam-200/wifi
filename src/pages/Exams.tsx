import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Card, Empty, Modal, Note, Page, Seg, Slider, bidi, fmtDate } from '../components/ui'
import { DIFF_LABEL, TOPICS, TYPE_LABEL } from '../data/questions'
import { COURSES } from '../data/courses'
import type { CourseId, Difficulty, ExamConfig, QType } from '../data/types'
import { poolSize, totals, weakQuestions } from '../lib/exam'
import { baseConfig, startExam } from '../lib/session'
import { useStore } from '../lib/store'

/** Asks before replacing an unfinished exam. */
export function useStart() {
  const nav = useNavigate(),
    active = useStore(s => s.active),
    [ask, setAsk] = useState<{ c: ExamConfig; ids?: string[] } | null>(null)
  const go = (c: ExamConfig, ids?: string[]) => {
    if (startExam(c, ids)) nav('/exams/run')
  }
  return {
    start: (c: ExamConfig, ids?: string[]) => (active ? setAsk({ c, ids }) : go(c, ids)),
    dialog: ask && active && (
      <Modal title="لديك اختبار لم يكتمل" onClose={() => setAsk(null)}>
        <p>بدء اختبار جديد يحذف إجابات «{active.config.title}» غير المسلّمة.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link className="btn btn-p" to="/exams/run">
            أكمل السابق
          </Link>
          <button
            className="btn"
            onClick={() => {
              setAsk(null)
              go(ask.c, ask.ids)
            }}
          >
            احذفه وابدأ الجديد
          </button>
        </div>
      </Modal>
    ),
  }
}
export function History({ kind }: { kind?: string }) {
  const at = useStore(s => s.attempts),
    list = at
      .filter(a => !kind || a.config.kind === kind)
      .slice()
      .reverse()
  if (!list.length) return <Empty title="لا محاولات محفوظة بعد">تظهر هنا كل محاولة سلّمتها بدرجتها وتفاصيلها.</Empty>
  return (
    <ul className="card divide-y divide-line">
      {list.map(a => {
        const t = totals(a)
        return (
          <li key={a.id}>
            <Link
              className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-card2"
              to={`/exams/result/${a.id}`}
            >
              <span className="flex-1 font-semibold">{a.config.title}</span>
              <span className="text-sm text-muted">{bidi(fmtDate(a.finishedAt))}</span>
              {t.pending > 0 && <span className="tag !text-warnt">{t.pending} بانتظار تقييمك</span>}
              <bdi
                className={`w-14 font-mono font-bold ${t.pct >= 85 ? 'text-okt' : t.pct >= 60 ? 'text-warnt' : 'text-errt'}`}
              >
                {t.pct}%
              </bdi>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
const OBJ: QType[] = ['mcq', 'tf', 'fill', 'wrong', 'match', 'calc', 'diagram', 'frame', 'scenario']
export default function Exams() {
  const { start, dialog } = useStart(),
    s = useStore(x => x),
    weak = weakQuestions(s.attempts, s.practice),
    [mode, setMode] = useState<'practice' | 'exam'>('exam'),
    [course, setCourse] = useState<CourseId>('principles'),
    [topic, setTopic] = useState(TOPICS[0].topic),
    [custom, setCustom] = useState(false)
  const pre: { t: string; d: string; c: ExamConfig; extra?: React.ReactNode; ids?: string[] }[] = [
    {
      t: 'اختبار سريع',
      d: '10 أسئلة موضوعية من المحاضرات الثلاث في 10 دقائق.',
      c: baseConfig({ kind: 'quick', title: 'اختبار سريع', count: 10, minutes: 10, types: OBJ }),
    },
    {
      t: 'اختبار محاضرة',
      d: '20 سؤالًا في 30 دقيقة، منها مقالي.',
      c: baseConfig({
        kind: 'lecture',
        title: `اختبار ${COURSES.find(c => c.id === course)!.titleEn}`,
        count: 20,
        minutes: 30,
        courses: [course],
      }),
      extra: (
        <select
          aria-label="المحاضرة"
          className="inp"
          value={course}
          onChange={e => setCourse(e.target.value as CourseId)}
        >
          {COURSES.map(c => (
            <option key={c.id} value={c.id}>
              {c.titleEn}
            </option>
          ))}
        </select>
      ),
    },
    {
      t: 'اختبار موضوع',
      d: 'حتى 12 سؤالًا من موضوع واحد في 15 دقيقة.',
      c: baseConfig({ kind: 'topic', title: `موضوع: ${topic}`, count: 12, minutes: 15, topics: [topic] }),
      extra: (
        <select aria-label="الموضوع" className="inp" value={topic} onChange={e => setTopic(e.target.value)}>
          {TOPICS.map(t => (
            <option key={t.topic}>{t.topic}</option>
          ))}
        </select>
      ),
    },
    {
      t: 'اختبار حسابي',
      d: '10 مسائل: تردد، طول موجي، dBm، SNR، Link Budget، Duration.',
      c: baseConfig({ kind: 'calc', title: 'اختبار حسابي', count: 10, minutes: 25, types: ['calc'] }),
    },
    {
      t: 'اختبار Wireshark',
      d: '12 سؤالًا على قراءة الإطارات ولقطات المحاضرة.',
      c: baseConfig({ kind: 'wireshark', title: 'اختبار Wireshark', count: 12, minutes: 20, types: ['frame'] }),
    },
    ...(weak.length
      ? [
          {
            t: 'نقاط ضعفك',
            d: `${Math.min(15, weak.length)} من الأسئلة التي أخطأت فيها.`,
            c: baseConfig({
              kind: 'weak',
              title: 'مراجعة نقاط الضعف',
              count: 15,
              minutes: 20,
              mode: 'practice' as const,
            }),
            ids: weak.slice(0, 15),
          },
        ]
      : []),
  ]
  return (
    <Page
      title="الاختبارات"
      sub="تُحفظ إجاباتك أثناء الحل، ويمكنك إغلاق الصفحة والعودة. المؤقت يستمر."
      actions={
        <Seg
          label="وضع الاختبار"
          value={mode}
          onChange={setMode}
          items={[
            { id: 'exam', label: 'وضع الاختبار' },
            { id: 'practice', label: 'وضع التدريب' },
          ]}
        />
      }
    >
      {dialog}
      <p className="-mt-3 mb-5 text-muted">
        {mode === 'exam' ? 'مؤقت، ولا تظهر الحلول إلا بعد التسليم.' : 'دون مؤقت، ويمكنك التحقق من كل إجابة فورًا.'}
      </p>
      {s.active && (
        <div className="mb-5">
          <Note tone="warn">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex-1">
                لديك اختبار لم يكتمل: <b>{s.active.config.title}</b>
              </span>
              <Link className="btn btn-p" to="/exams/run">
                أكمل الاختبار
              </Link>
            </div>
          </Note>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {pre.map(x => (
          <Card key={x.t} className="flex flex-col gap-3">
            <h2 className="text-lg">{bidi(x.t)}</h2>
            <p className="flex-1 text-muted">{bidi(x.d)}</p>
            {x.extra}
            <button
              className="btn btn-p self-start"
              onClick={() => start({ ...x.c, mode, minutes: mode === 'exam' ? x.c.minutes : 0 }, x.ids)}
            >
              ابدأ
            </button>
          </Card>
        ))}
        <Card className="flex flex-col gap-3 border-dashed">
          <h2 className="text-lg">اختبار مخصص</h2>
          <p className="flex-1 text-muted">اختر المحاضرات والأنواع والمستوى والمدة.</p>
          <button className="btn self-start" onClick={() => setCustom(true)}>
            خصّص
          </button>
        </Card>
      </div>
      <p className="mt-4 text-muted">
        الاختبار الشامل بتوزيع درجات كامل في صفحة{' '}
        <Link className="font-bold text-bluet hover:underline" to="/final">
          الاختبار النهائي
        </Link>
        .
      </p>
      <h2 className="mb-3 mt-8 text-lg">المحاولات السابقة</h2>
      <History />
      {custom && (
        <Custom
          mode={mode}
          onClose={() => setCustom(false)}
          start={c => {
            setCustom(false)
            start(c)
          }}
        />
      )}
    </Page>
  )
}
function Custom({
  mode,
  onClose,
  start,
}: {
  mode: 'practice' | 'exam'
  onClose: () => void
  start: (c: ExamConfig) => void
}) {
  const [cs, setCs] = useState<CourseId[]>([]),
    [ts, setTs] = useState<QType[]>([]),
    [ds, setDs] = useState<Difficulty[]>([]),
    [n, setN] = useState(15),
    [m, setM] = useState(20)
  const c = baseConfig({
      kind: 'custom',
      title: 'اختبار مخصص',
      count: n,
      minutes: mode === 'exam' ? m : 0,
      courses: cs,
      types: ts,
      difficulties: ds,
      mode,
    }),
    size = poolSize(c)
  const chips = <T extends string>(l: string, o: [T, string][], v: T[], f: (x: T[]) => void) => (
    <fieldset>
      <legend className="mb-1.5 text-sm font-bold">
        {l} <span className="font-normal text-muted">(بلا اختيار = الكل)</span>
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {o.map(([k, t]) => (
          <button
            key={k}
            type="button"
            aria-pressed={v.includes(k)}
            className={`btn !min-h-9 !px-3 ${v.includes(k) ? 'btn-on' : ''}`}
            onClick={() => f(v.includes(k) ? v.filter(x => x !== k) : [...v, k])}
          >
            {t}
          </button>
        ))}
      </div>
    </fieldset>
  )
  return (
    <Modal wide title="اختبار مخصص" onClose={onClose}>
      <div className="space-y-4">
        {chips(
          'المحاضرات',
          COURSES.map(x => [x.id, x.titleEn]),
          cs,
          setCs,
        )}
        {chips('أنواع الأسئلة', Object.entries(TYPE_LABEL) as [QType, string][], ts, setTs)}
        {chips('المستوى', Object.entries(DIFF_LABEL) as [Difficulty, string][], ds, setDs)}
        <div className="grid gap-4 sm:grid-cols-2">
          <Slider label="عدد الأسئلة" value={n} min={5} max={50} onChange={setN} />
          {mode === 'exam' && (
            <Slider label="المدة" value={m} min={5} max={120} step={5} show={`${m} min`} onChange={setM} />
          )}
        </div>
        <p className="text-muted" role="status">
          {size
            ? `المتاح ${size} سؤالًا${size < n ? `، لذلك سيضم الاختبار ${size} فقط.` : '.'}`
            : 'لا توجد أسئلة بهذه المعايير.'}
        </p>
        <button className="btn btn-p" disabled={!size} onClick={() => start(c)}>
          ابدأ الاختبار
        </button>
      </div>
    </Modal>
  )
}
