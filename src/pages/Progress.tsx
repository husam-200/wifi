import { Link } from 'react-router-dom'
import {
  Bar as RBar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Bar, Card, Empty, Page, bidi } from '../components/ui'
import { COURSES } from '../data/courses'
import { LESSONS, lessonById } from '../data/lessons'
import { FLASHCARDS } from '../data/flashcards'
import { ASSIGNMENTS } from '../data/assignments'
import { SLIDES } from '../lib/search'
import { topicStats, totals, weakQuestions } from '../lib/exam'
import { DAY } from '../lib/srs'
import { dayKey, useStore } from '../lib/store'
import { CHALLENGES } from '../labs/Channels'

const tip = {
  contentStyle: {
    background: 'var(--card2)',
    border: '1px solid var(--line2)',
    borderRadius: 10,
    color: 'var(--text)',
  },
  labelStyle: { color: 'var(--muted)' },
  cursor: { fill: 'var(--card2)', stroke: 'var(--line2)' },
}
export default function Progress() {
  const s = useStore(x => x),
    st = topicStats(s.attempts, s.practice),
    weak = st.filter(t => t.n >= 3 && t.pct < 70),
    wq = weakQuestions(s.attempts, s.practice).length,
    due = FLASHCARDS.filter(c => s.srs[c.id]?.due <= Date.now()).length,
    next = LESSONS.find(l => !s.done[l.id])
  const days = Array.from({ length: 14 }, (_, i) => {
      const k = dayKey(Date.now() - (13 - i) * DAY)
      return { d: k.slice(5).replace('-', '/'), m: Math.round((s.time[k] ?? 0) / 60) }
    }),
    ex = s.attempts.map((a, i) => ({ n: i + 1, pct: totals(a).pct, t: a.config.title })),
    total = Object.values(s.time).reduce((a, b) => a + b, 0)
  const any =
    Object.keys(s.done).length +
      s.attempts.length +
      Object.keys(s.practice).length +
      Object.keys(s.srs).length +
      total >
    0
  const rec: { to: string; t: string; w: string }[] = [
    ...weak.slice(0, 3).map(t => {
      const l = LESSONS.find(x =>
        COURSES.flatMap(c => c.chapters)
          .find(ch => ch.title === t.topic)
          ?.lessons.includes(x.id),
      )
      return {
        to: l ? `/lesson/${l.id}` : `/bank?topic=${encodeURIComponent(t.topic)}`,
        t: `راجع: ${t.topic}`,
        w: `${t.pct}% من ${t.n} إجابات`,
      }
    }),
    ...(wq ? [{ to: '/bank?s=wrong', t: 'أعد الأسئلة التي أخطأت فيها', w: `${wq} سؤالًا` }] : []),
    ...(due ? [{ to: '/flashcards', t: 'راجع البطاقات المستحقة', w: `${due} بطاقة` }] : []),
    ...(next ? [{ to: `/lesson/${next.id}`, t: `الدرس التالي: ${next.titleAr}`, w: lessonById[next.id].titleEn }] : []),
  ]
  const items: [string, number, number][] = [
    ['الدروس', LESSONS.filter(l => s.done[l.id]).length, LESSONS.length],
    ['الشرائح', SLIDES.filter(x => s.slides[`${x.course}/${x.n}`]).length, SLIDES.length],
    ['البطاقات التي بدأتها', FLASHCARDS.filter(c => s.srs[c.id]).length, FLASHCARDS.length],
    ['التكليفات', ASSIGNMENTS.filter(a => s.assign[a.id]?.shown).length, ASSIGNMENTS.length],
    ['تحديات القنوات', CHALLENGES.filter(c => s.challenges[c.id]).length, CHALLENGES.length],
  ]
  return (
    <Page title="تقدمي" sub="كل الأرقام محسوبة من نشاطك المسجل في هذا المتصفح.">
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <h2 className="mb-4">الإنجاز</h2>
          <ul className="space-y-4">
            {items.map(([l, a, b]) => (
              <li key={l}>
                <div className="mb-1 flex justify-between">
                  <span>{l}</span>
                  <bdi className="font-mono text-muted">
                    {a} / {b}
                  </bdi>
                </div>
                <Bar v={Math.round((a / b) * 100)} label={l} />
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-3">ماذا تفعل الآن؟</h2>
          <ul className="divide-y divide-line">
            {rec.map(r => (
              <li key={r.to + r.t}>
                <Link to={r.to} className="block py-2.5 hover:text-bluet">
                  <span className="font-semibold">{bidi(r.t)}</span>
                  <span className="block text-sm text-muted">{bidi(r.w)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {!any ? (
        <div className="mt-5">
          <Empty
            title="لا نشاط مسجل بعد"
            action={
              <Link className="btn btn-p" to="/path">
                ابدأ أول درس
              </Link>
            }
          >
            ستظهر هنا درجاتك ووقت دراستك ونقاط ضعفك.
          </Empty>
        </div>
      ) : (
        <>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <Card>
              <h2>وقت الدراسة</h2>
              <p className="mb-3 text-sm text-muted">
                دقائق آخر 14 يومًا. المجموع{' '}
                {bidi(`${Math.floor(total / 3600)} h ${Math.round((total % 3600) / 60)} min`)}
              </p>
              <div dir="ltr" className="h-56">
                <ResponsiveContainer>
                  <BarChart data={days} margin={{ left: -20 }}>
                    <CartesianGrid stroke="var(--line)" vertical={false} />
                    <XAxis dataKey="d" tick={{ fill: 'var(--muted)', fontSize: 11 }} stroke="var(--line2)" />
                    <YAxis allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} stroke="var(--line2)" />
                    <Tooltip {...tip} formatter={v => [`${v} min`, 'الدراسة']} />
                    <RBar dataKey="m" fill="var(--blue)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card>
              <h2>درجات الاختبارات</h2>
              <p className="mb-3 text-sm text-muted">نسبة كل محاولة بالترتيب.</p>
              {ex.length ? (
                <div dir="ltr" className="h-56">
                  <ResponsiveContainer>
                    <LineChart data={ex} margin={{ left: -20, right: 10 }}>
                      <CartesianGrid stroke="var(--line)" vertical={false} />
                      <XAxis dataKey="n" tick={{ fill: 'var(--muted)', fontSize: 11 }} stroke="var(--line2)" />
                      <YAxis domain={[0, 100]} tick={{ fill: 'var(--muted)', fontSize: 11 }} stroke="var(--line2)" />
                      <Tooltip
                        {...tip}
                        formatter={v => [`${v}%`, 'النتيجة']}
                        labelFormatter={n => ex[Number(n) - 1]?.t}
                      />
                      <Line
                        dataKey="pct"
                        stroke="var(--cyan)"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: 'var(--cyan)' }}
                        isAnimationActive={s.settings.motion}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="py-10 text-center text-muted">لم تسلّم اختبارًا بعد.</p>
              )}
            </Card>
          </div>
          <Card className="mt-5">
            <h2 className="mb-3">الدقة بحسب الموضوع</h2>
            {st.length ? (
              <ul className="grid gap-x-8 gap-y-3 md:grid-cols-2">
                {st.map(t => (
                  <li key={t.topic}>
                    <div className="mb-1 flex justify-between gap-3">
                      <Link className="font-semibold hover:underline" to={`/bank?topic=${encodeURIComponent(t.topic)}`}>
                        {t.topic}
                      </Link>
                      <span className="text-sm text-muted">
                        <bdi className="font-mono">{t.pct}%</bdi> من {t.n}
                      </span>
                    </div>
                    <Bar v={t.pct} label={t.topic} tone={t.pct >= 80 ? 'bg-ok' : t.pct >= 50 ? 'bg-warn' : 'bg-err'} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">أجب عن أسئلة من البنك أو الاختبارات لتظهر دقتك.</p>
            )}
          </Card>
        </>
      )}
    </Page>
  )
}
