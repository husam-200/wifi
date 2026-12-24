import { Component, lazy, Suspense, type ReactNode } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { Empty, Page } from './components/ui'
import Dashboard from './pages/Dashboard'

const L = {
  Path: lazy(() => import('./pages/Path')),
  Lesson: lazy(() => import('./pages/Lesson')),
  Slides: lazy(() => import('./pages/Slides')),
  Library: lazy(() => import('./pages/Library')),
  Compare: lazy(() => import('./pages/Compare')),
  Formulas: lazy(() => import('./pages/Formulas')),
  Lab: lazy(() => import('./pages/Lab')),
  Analyzer: lazy(() => import('./pages/Analyzer')),
  MindMaps: lazy(() => import('./pages/MindMaps')),
  Flashcards: lazy(() => import('./pages/Flashcards')),
  Bank: lazy(() => import('./pages/Bank')),
  Exams: lazy(() => import('./pages/Exams')),
  Final: lazy(() => import('./pages/Final')),
  Run: lazy(() => import('./pages/ExamRun')),
  Result: lazy(() => import('./pages/ExamResult')),
  Assignments: lazy(() => import('./pages/Assignments')),
  Tutor: lazy(() => import('./pages/Tutor')),
  Notes: lazy(() => import('./pages/Notes')),
  Progress: lazy(() => import('./pages/Progress')),
  Settings: lazy(() => import('./pages/Settings')),
}
class Boundary extends Component<{ children: ReactNode }, { e: Error | null }> {
  state = { e: null as Error | null }
  static getDerivedStateFromError(e: Error) {
    return { e }
  }
  render() {
    return this.state.e ? (
      <Page title="حدث خطأ في هذه الصفحة">
        <Empty
          title="تعذر عرض الصفحة"
          action={
            <button className="btn btn-p" onClick={() => location.reload()}>
              إعادة التحميل
            </button>
          }
        >
          بياناتك محفوظة في المتصفح. {this.state.e.message}
        </Empty>
      </Page>
    ) : (
      this.props.children
    )
  }
}
const Wait = ({ children }: { children: ReactNode }) => {
  const p = useLocation().pathname.split('/')[1]
  return (
    <Boundary key={p}>
      <Suspense
        fallback={
          <p role="status" className="p-8 text-muted">
            جارٍ تحميل الصفحة…
          </p>
        }
      >
        {children}
      </Suspense>
    </Boundary>
  )
}
const w = (C: React.ComponentType) => (
  <Wait>
    <C />
  </Wait>
)

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={w(Dashboard)} />
        <Route path="path" element={w(L.Path)} />
        <Route path="lesson/:id" element={w(L.Lesson)} />
        <Route path="slides/:course?/:n?" element={w(L.Slides)} />
        <Route path="library" element={w(L.Library)} />
        <Route path="compare" element={w(L.Compare)} />
        <Route path="formulas" element={w(L.Formulas)} />
        <Route path="lab/:tab?" element={w(L.Lab)} />
        <Route path="analyzer" element={w(L.Analyzer)} />
        <Route path="mindmaps" element={w(L.MindMaps)} />
        <Route path="flashcards" element={w(L.Flashcards)} />
        <Route path="bank" element={w(L.Bank)} />
        <Route path="exams" element={w(L.Exams)} />
        <Route path="exams/run" element={w(L.Run)} />
        <Route path="exams/result/:id" element={w(L.Result)} />
        <Route path="final" element={w(L.Final)} />
        <Route path="assignments" element={w(L.Assignments)} />
        <Route path="tutor" element={w(L.Tutor)} />
        <Route path="notes" element={w(L.Notes)} />
        <Route path="progress" element={w(L.Progress)} />
        <Route path="settings" element={w(L.Settings)} />
        <Route
          path="*"
          element={
            <Page title="الصفحة غير موجودة">
              <Empty
                title="الرابط غير صحيح"
                action={
                  <Link className="btn btn-p" to="/">
                    لوحة التحكم
                  </Link>
                }
              />
            </Page>
          }
        />
      </Route>
    </Routes>
  )
}
