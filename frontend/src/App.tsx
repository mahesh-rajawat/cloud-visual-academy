import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import Compare from './pages/Compare'
import Course from './pages/Course'
import Coverage from './pages/Coverage'
import Dashboard from './pages/Dashboard'
import Diagnostic from './pages/Diagnostic'
import ExamGuide from './pages/ExamGuide'
import ClearUp from './pages/ClearUp'
import LessonPage from './pages/Lesson'
import { AnimationLibrary, Labs } from './pages/Library'
import { Analytics, Bookmarks, Search, SettingsPage } from './pages/Misc'
import Practice from './pages/Practice'
import Reviews from './pages/Reviews'
import Sprint from './pages/Sprint'
import { PLAN_EXAMS, examEnabled, labs } from './services/curriculum'

// The sandbox is a separate section with its own engine, loaded only when opened.
const SandboxHome = lazy(() => import('./sandbox/ui/SandboxHome'))
const SandboxLab = lazy(() => import('./sandbox/ui/SandboxLab'))

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/course/:exam" element={<Course />} />
        <Route path="/lesson/:lessonId" element={<LessonPage />} />
        {PLAN_EXAMS.length > 0 && <Route path="/sprint" element={<Sprint />} />}
        {examEnabled('az-104') && <Route path="/exam-guide" element={<ExamGuide />} />}
        {examEnabled('az-104') && <Route path="/clear-up" element={<ClearUp />} />}
        {examEnabled('az-900') && <Route path="/diagnostic" element={<Diagnostic />} />}
        <Route path="/practice" element={<Practice />} />
        <Route path="/reviews" element={<Reviews />} />
        <Route path="/animations" element={<AnimationLibrary />} />
        <Route path="/labs" element={<Labs />} />
        {labs.length > 0 && <Route path="/sandbox" element={<Suspense fallback={<p>Loading the sandbox…</p>}><SandboxHome /></Suspense>} />}
        {labs.length > 0 && <Route path="/sandbox/lab/:labId" element={<Suspense fallback={<p>Loading the lab…</p>}><SandboxLab /></Suspense>} />}
        {examEnabled('aws-clf-c02') && <Route path="/compare" element={<Compare />} />}
        <Route path="/coverage" element={<Coverage />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/bookmarks" element={<Bookmarks />} />
        <Route path="/search" element={<Search />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<p>Page not found.</p>} />
      </Routes>
    </Layout>
  )
}
