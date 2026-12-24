import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Bar, Card, Empty, Note, Page, Seg, fmtDate } from '../components/ui'
import { AnswerInput, QHead, Rubric, STATUS, Solution } from '../components/Question'
import { isEssay, questionById } from '../data/questions'
import { topicStats, totals } from '../lib/exam'
import { baseConfig, gradeEssay } from '../lib/session'
import { useStore } from '../lib/store'
import { useStart } from './Exams'

export default function ExamResult() {
  const { id } = useParams(),
    a = useStore(s => s.attempts.find(x => x.id === id)),
    [f, setF] = useState<'all' | 'bad' | 'essay'>('all'),
    { start, dialog } = useStart()
  if (!a)
    return (
      <Page title="النتيجة غير موجودة">
        <Empty
          title="لا توجد محاولة بهذا الرابط"
          action={
            <Link className="btn btn-p" to="/exams">
              الاختبارات
            </Link>
          }
        />
      </Page>
    )
  const t = totals(a),
    ts = topicStats([a], {}),
    mins = Math.max(1, Math.round((a.finishedAt - a.startedAt) / 60000)),
    list = a.answers
      .map((x, i) => ({ x, i, q: questionById[x.qid] }))
      .filter(
        o => o.q && (f === 'all' || (f === 'essay' ? isEssay(o.q.type) : !['correct', 'pending'].includes(o.x.status))),
      ),
    bad = a.answers.filter(x => ['wrong', 'partial', 'blank'].includes(x.status)).map(x => x.qid),
    max = a.answers.reduce((s, x) => s + x.max, 0)
  return (
    <Page
      title={a.config.title}
      sub={`${fmtDate(a.finishedAt)}، استغرق ${mins} دقيقة`}
      actions={
        <>
          {bad.length > 0 && (
            <button
              className="btn btn-p"
              onClick={() =>
                start(
                  baseConfig({
                    kind: 'weak',
                    title: `إعادة أخطاء: ${a.config.title}`,
                    count: bad.length,
                    minutes: 0,
                    mode: 'practice',
                  }),
                  bad,
                )
              }
            >
              أعد الأسئلة الخاطئة
            </button>
          )}
          <Link className="btn" to="/exams">
            الاختبارات
          </Link>
        </>
      }
    >
      {dialog}
      <div className="grid gap-5 lg:grid-cols-[1fr_1.5fr]">
        <Card className="!p-6">
          <p className="text-muted">{t.pending ? 'النتيجة حتى الآن' : 'النتيجة'}</p>
          {t.max ? (
            <>
              <p
                className={`font-mono text-5xl font-bold ${t.pct >= 85 ? 'text-okt' : t.pct >= 60 ? 'text-warnt' : 'text-errt'}`}
                data-testid="score"
              >
                <bdi>{t.pct}%</bdi>
              </p>
              <p className="mt-1 text-lg">
                <bdi>
                  {t.score} / {t.max}
                </bdi>{' '}
                درجة
              </p>
            </>
          ) : (
            <p className="text-xl font-bold">لم تُحسب بعد</p>
          )}
          <p className="mt-3 text-muted">
            {t.correct} صحيحة بالكامل، {t.blank} بلا إجابة، من {a.answers.length} سؤالًا.
          </p>
          {t.pending > 0 && (
            <div className="mt-4">
              <Note tone="warn">
                {t.pending} من الأسئلة المقالية بانتظار تقييمك. لا تدخل في النسبة حتى تقيّمها. مجموع الاختبار الكامل{' '}
                {max} درجة.{' '}
                <button className="font-bold underline" onClick={() => setF('essay')}>
                  قيّمها الآن
                </button>
              </Note>
            </div>
          )}
        </Card>
        <Card className="!p-6">
          <h2 className="mb-3">الأداء بحسب الموضوع</h2>
          {ts.length ? (
            <ul className="space-y-3">
              {ts.map(x => (
                <li key={x.topic}>
                  <div className="flex justify-between gap-3 text-sm">
                    <Link className="font-semibold hover:underline" to={`/bank?topic=${encodeURIComponent(x.topic)}`}>
                      {x.topic}
                    </Link>
                    <span className="text-muted">
                      <bdi>
                        {Math.round(x.score * 100) / 100} / {x.max}
                      </bdi>
                    </span>
                  </div>
                  <Bar v={x.pct} label={x.topic} tone={x.pct >= 80 ? 'bg-ok' : x.pct >= 50 ? 'bg-warn' : 'bg-err'} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">تظهر بعد تقييم الأسئلة.</p>
          )}
        </Card>
      </div>
      <div className="mb-4 mt-8 flex flex-wrap items-center gap-3">
        <h2 className="flex-1 text-lg">مراجعة الإجابات</h2>
        <Seg
          label="التصفية"
          value={f}
          onChange={setF}
          items={[
            { id: 'all', label: 'الكل' },
            { id: 'bad', label: 'الخاطئة' },
            { id: 'essay', label: 'المقالية' },
          ]}
        />
      </div>
      {!list.length ? (
        <Empty title="لا توجد أسئلة في هذه التصفية" />
      ) : (
        <div className="space-y-4">
          {list.map(({ x, i, q }) => (
            <Card key={x.qid} className="space-y-4 !p-5">
              <div className="flex items-center justify-between">
                <b className={STATUS[x.status][1]}>{STATUS[x.status][0]}</b>
                <bdi className="font-mono text-muted">
                  {x.status === 'pending' ? '—' : x.score} / {x.max}
                </bdi>
              </div>
              <QHead q={q} n={i + 1} />
              {x.status !== 'blank' && (
                <div>
                  <p className="mb-1.5 text-sm font-bold">إجابتك</p>
                  {isEssay(q.type) ? (
                    <p dir="auto" className="whitespace-pre-line rounded-xl border border-line p-3">
                      {String(x.value)}
                    </p>
                  ) : (
                    <AnswerInput q={q} value={x.value} onChange={() => {}} locked show />
                  )}
                </div>
              )}
              <Solution q={q} />
              {isEssay(q.type) && x.status !== 'blank' && (
                <Rubric q={q} value={x.rubric} onChange={r => gradeEssay(a.id, q.id, r)} />
              )}
            </Card>
          ))}
        </div>
      )}
    </Page>
  )
}
