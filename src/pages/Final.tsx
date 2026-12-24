import { useState } from 'react'
import { Card, Page, Table } from '../components/ui'
import { QUESTIONS, questionById } from '../data/questions'
import type { QType, Question } from '../data/types'
import { rng, shuffle } from '../lib/exam'
import { baseConfig } from '../lib/session'
import { COURSES } from '../data/courses'
import { History, useStart } from './Exams'

/** Section blueprint: every section draws evenly from the three lectures. */
const SEC: { t: string; types: QType[]; n: number }[] = [
  { t: 'اختيار من متعدد', types: ['mcq'], n: 9 },
  { t: 'صح وخطأ وإكمال', types: ['tf', 'fill'], n: 9 },
  { t: 'تصحيح المصطلح والمطابقة', types: ['wrong', 'match'], n: 6 },
  { t: 'مسائل حسابية', types: ['calc'], n: 5 },
  { t: 'تحليل رسم وإطار وسيناريو', types: ['diagram', 'frame', 'scenario'], n: 6 },
  { t: 'مقالي: عرّف، اشرح، قارن، علل', types: ['define', 'list', 'explain', 'compare', 'why'], n: 5 },
]
export function buildFinal(seed: number): string[] {
  const r = rng(seed),
    out: string[] = [],
    used = new Set<string>()
  for (const s of SEC) {
    const pools = shuffle(
      COURSES.map(c =>
        shuffle(
          QUESTIONS.filter(q => q.course === c.id && s.types.includes(q.type)),
          r,
        ),
      ),
      r,
    )
    let got = 0,
      i = 0
    while (got < s.n && pools.some(p => p.length)) {
      const q: Question | undefined = pools[i++ % pools.length].pop()
      if (q && !used.has(q.id)) {
        used.add(q.id)
        out.push(q.id)
        got++
      }
    }
  }
  return out
}
export default function Final() {
  const { start, dialog } = useStart(),
    [seed, setSeed] = useState(() => Math.floor(Math.random() * 2 ** 31)),
    ids = buildFinal(seed),
    qs = ids.map(i => questionById[i]),
    max = qs.reduce((a, q) => a + q.points, 0)
  const rows = SEC.map(s => {
    const x = qs.filter(q => s.types.includes(q.type))
    return [s.t, String(x.length), String(x.reduce((a, q) => a + q.points, 0))]
  })
  return (
    <Page title="الاختبار النهائي" sub="نموذج تدريبي شامل للمحاضرات الثلاث. ليس نسخة من اختبار الدكتور.">
      {dialog}
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card className="!p-6">
          <Table
            t={{ head: ['القسم', 'الأسئلة', 'الدرجات'], rows: [...rows, ['المجموع', String(ids.length), String(max)]] }}
          />
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              className="btn btn-p"
              onClick={() => {
                start(baseConfig({ kind: 'final', title: 'الاختبار النهائي', count: ids.length, minutes: 90 }), ids)
                setSeed(seed + 1)
              }}
            >
              ابدأ الاختبار، 90 دقيقة
            </button>
          </div>
        </Card>
        <Card className="!p-6">
          <h2 className="mb-3">قبل أن تبدأ</h2>
          <ul className="list-disc space-y-2 ps-5">
            <li>تُسحب أسئلة مختلفة في كل محاولة، موزعة على المحاضرات الثلاث.</li>
            <li>المؤقت يستمر حتى لو أغلقت الصفحة، ويُسلَّم الاختبار تلقائيًا عند انتهائه.</li>
            <li>علّم السؤال الصعب وارجع إليه من خريطة الأسئلة.</li>
            <li>الأسئلة المقالية تقيّمها بنفسك بعد التسليم بمقارنة إجابتك بالنموذج والمعايير.</li>
          </ul>
        </Card>
      </div>
      <h2 className="mb-3 mt-8 text-lg">محاولات الاختبار النهائي</h2>
      <History kind="final" />
    </Page>
  )
}
