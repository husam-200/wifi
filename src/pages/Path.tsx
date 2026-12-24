import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Circle, CircleDot } from 'lucide-react'
import { Bar, Card, Page, Seg, bidi } from '../components/ui'
import { COURSES, courseById } from '../data/courses'
import { lessonById } from '../data/lessons'
import type { CourseId } from '../data/types'
import { useStore } from '../lib/store'

export default function Path() {
  const [q, set] = useSearchParams(),
    c = courseById[q.get('c') as CourseId] ?? COURSES[0],
    done = useStore(s => s.done),
    opened = useStore(s => s.opened)
  const all = c.chapters.flatMap(x => x.lessons),
    d = all.filter(l => done[l]).length
  return (
    <Page
      title="مسار التعلم"
      sub="ثلاث محاضرات بالترتيب. كل درس مرتبط بشرائحه الأصلية."
      actions={
        <Seg
          label="المحاضرة"
          value={c.id}
          onChange={x => set({ c: x }, { replace: true })}
          items={COURSES.map(x => ({ id: x.id, label: `${x.order}. ${x.titleEn}` }))}
        />
      }
    >
      <div className="mb-6 max-w-xl">
        <p className="mb-2">{bidi(c.desc)}</p>
        <Bar v={Math.round((d / all.length) * 100)} label="تقدم المحاضرة" />
        <p className="mt-1 text-sm text-muted">
          {d} من {all.length} درسًا
        </p>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        {c.chapters.map(ch => (
          <Card key={ch.id} className="!p-0">
            <div className="border-b border-line px-5 py-3">
              <h2 className="text-lg">{ch.title}</h2>
              <p className="font-en text-sm text-muted">{ch.titleEn}</p>
            </div>
            <ol>
              {ch.lessons.map(id => {
                const l = lessonById[id],
                  I = done[id] ? CheckCircle2 : opened[id] ? CircleDot : Circle
                return (
                  <li key={id} className="border-b border-line last:border-0">
                    <Link to={`/lesson/${id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-card2">
                      <I
                        size={20}
                        className={`shrink-0 ${done[id] ? 'text-okt' : opened[id] ? 'text-warnt' : 'text-muted'}`}
                        aria-label={done[id] ? 'مكتمل' : opened[id] ? 'بدأته' : 'لم يبدأ'}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{bidi(l.titleAr)}</span>
                        <span className="block text-sm text-muted">
                          <bdi>{l.titleEn}</bdi>
                        </span>
                      </span>
                      <span className="tag shrink-0">
                        شريحة {l.src[0].slides[0]}
                        {l.src[0].slides.length > 1 && '+'}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ol>
          </Card>
        ))}
      </div>
    </Page>
  )
}
