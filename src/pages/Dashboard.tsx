import { Link } from 'react-router-dom'
import { ArrowLeft, Layers, Timer } from 'lucide-react'
import { Bar, Card, Page, bidi, fmtDate, num } from '../components/ui'
import { COURSES } from '../data/courses'
import { LESSONS, lessonById } from '../data/lessons'
import { FLASHCARDS } from '../data/flashcards'
import { QUESTIONS } from '../data/questions'
import { SLIDES } from '../lib/search'
import { topicStats, totals, weakQuestions } from '../lib/exam'
import { dayKey, useStore } from '../lib/store'

export default function Dashboard() {
  const s = useStore(x => x),
    next = LESSONS.find(l => !s.done[l.id]),
    now = Date.now()
  const due = FLASHCARDS.filter(c => s.srs[c.id] && s.srs[c.id].due <= now).length,
    weak = topicStats(s.attempts, s.practice)
      .filter(t => t.n >= 3 && t.pct < 70)
      .slice(0, 4),
    wq = weakQuestions(s.attempts, s.practice).length
  const last = s.attempts.at(-1),
    lt = last && totals(last),
    done = LESSONS.filter(l => s.done[l.id]).length,
    resume = s.last && s.last.to.startsWith('/lesson/') && !s.done[s.last.to.slice(8)] ? s.last : null
  const go = resume ?? (next ? { to: `/lesson/${next.id}`, title: next.titleAr } : null),
    gl = go && lessonById[go.to.slice(8)],
    mins = Math.round((s.time[dayKey()] ?? 0) / 60)
  const answered =
    Object.values(s.practice).reduce((a, p) => a + p.ok + p.bad, 0) +
    s.attempts.reduce((a, t) => a + t.answers.filter(x => x.status !== 'blank').length, 0)
  return (
    <Page
      title={s.settings.name ? `مرحبًا ${s.settings.name}` : 'لوحة التحكم'}
      sub="مقرر الشبكات اللاسلكية، د. عدنان حيدر"
    >
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="flex flex-col justify-between gap-6 !p-6">
          {go && gl ? (
            <>
              <div>
                <p className="text-muted">{resume ? 'تابع من حيث توقفت' : done ? 'الدرس التالي' : 'ابدأ من هنا'}</p>
                <h2 className="mt-1 text-2xl">{bidi(gl.titleAr)}</h2>
                <p className="font-en text-muted" dir="ltr" style={{ textAlign: 'right' }}>
                  {gl.titleEn}
                </p>
                <p className="mt-3 max-w-[60ch]">{bidi(gl.summary.replace(/[*$]/g, ''))}</p>
              </div>
              <Link to={go.to} className="btn btn-p self-start">
                {resume ? 'أكمل الدرس' : 'افتح الدرس'}
                <ArrowLeft size={18} />
              </Link>
            </>
          ) : (
            <>
              <h2 className="text-2xl">أكملت كل الدروس</h2>
              <Link to="/final" className="btn btn-p self-start">
                الاختبار النهائي
                <ArrowLeft size={18} />
              </Link>
            </>
          )}
        </Card>
        <Card>
          <h2 className="mb-3">للمراجعة الآن</h2>
          <ul className="divide-y divide-line">
            {s.active && (
              <li>
                <Link
                  to="/exams/run"
                  className="flex items-center justify-between gap-3 py-3 font-semibold text-warnt hover:underline"
                >
                  <span className="flex items-center gap-2">
                    <Timer size={18} />
                    {s.active.config.title}
                  </span>
                  أكمل
                </Link>
              </li>
            )}
            <li>
              <Link to="/flashcards" className="flex items-center justify-between gap-3 py-3 hover:text-bluet">
                <span className="flex items-center gap-2">
                  <Layers size={18} className="text-muted" />
                  بطاقات مستحقة
                </span>
                <bdi className="font-mono font-bold">{due}</bdi>
              </Link>
            </li>
            <li>
              <Link
                to={wq ? '/bank?s=wrong' : '/bank'}
                className="flex items-center justify-between gap-3 py-3 hover:text-bluet"
              >
                <span>أسئلة أخطأت فيها</span>
                <bdi className="font-mono font-bold">{wq}</bdi>
              </Link>
            </li>
            {weak.map(t => (
              <li key={t.topic}>
                <Link
                  to={`/bank?topic=${encodeURIComponent(t.topic)}`}
                  className="flex items-center justify-between gap-3 py-3 hover:text-bluet"
                >
                  <span>{t.topic}</span>
                  <bdi className="font-mono text-errt">{t.pct}%</bdi>
                </Link>
              </li>
            ))}
          </ul>
          {!weak.length && (
            <p className="mt-2 text-sm text-muted">
              تظهر الموضوعات الضعيفة بعد إجابة ثلاثة أسئلة على الأقل في الموضوع.
            </p>
          )}
        </Card>
      </div>
      <h2 className="mb-3 mt-8 text-lg">المحاضرات الثلاث</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {COURSES.map(c => {
          const ls = c.chapters.flatMap(x => x.lessons),
            d = ls.filter(l => s.done[l]).length,
            sl = SLIDES.filter(x => x.course === c.id).length
          return (
            <Card key={c.id} className="flex flex-col">
              <h3 className="font-en text-lg" dir="ltr" style={{ textAlign: 'right' }}>
                {c.titleEn}
              </h3>
              <p className="text-muted">{c.titleAr}</p>
              <p className="my-3 flex-1 text-[.92rem]">{bidi(c.desc)}</p>
              <Bar v={Math.round((d / ls.length) * 100)} label={`تقدم ${c.titleEn}`} />
              <p className="mt-1.5 text-sm text-muted">
                {d} من {ls.length} درسًا، {sl} شريحة
              </p>
              <div className="mt-3 flex gap-2">
                <Link className="btn" to={`/path?c=${c.id}`}>
                  الدروس
                </Link>
                <Link className="btn btn-g" to={`/slides/${c.id}/1`}>
                  الشرائح
                </Link>
              </div>
            </Card>
          )
        })}
      </div>
      <h2 className="mb-3 mt-8 text-lg">نشاطك</h2>
      <Card>
        <dl className="grid grid-cols-2 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
          {(
            [
              ['دروس مكتملة', `${done} / ${LESSONS.length}`],
              ['شرائح شاهدتها', `${Object.keys(s.slides).length} / ${SLIDES.length}`],
              ['إجابات سجلتها', String(answered)],
              ['وقت الدراسة اليوم', num(mins, 'دقيقة', 'دقيقتان', 'دقائق', 'دقيقة')],
              ['آخر اختبار', lt ? `${lt.pct}%` : 'لا يوجد'],
            ] as const
          ).map(([k, v]) => (
            <div key={k}>
              <dt className="text-sm text-muted">{k}</dt>
              <dd className="text-xl font-bold">{bidi(v)}</dd>
            </div>
          ))}
        </dl>
        {last && (
          <p className="mt-4 text-sm text-muted">
            {last.config.title}، {bidi(fmtDate(last.finishedAt))}.{' '}
            <Link className="font-bold text-bluet hover:underline" to={`/exams/result/${last.id}`}>
              افتح النتيجة
            </Link>
          </p>
        )}
      </Card>
      <p className="mt-4 text-sm text-muted">
        تتضمن المنصة {QUESTIONS.length} سؤالًا تدريبيًا أُعدت من المحاضرات، وليست أسئلة اختبار الدكتور.
      </p>
    </Page>
  )
}
