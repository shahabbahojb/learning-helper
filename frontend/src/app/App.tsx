import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { useAuth } from './AuthProvider'
import { Spinner } from '../components/ui/Spinner'
import { LoginPage, SetupPage } from '../features/auth/AuthPages'
import { AppShell } from './AppShell'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { TopicsPage } from '../features/topics/TopicsPage'
import { TaxonomyPage } from '../features/taxonomy/TaxonomyPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { FocusAreaPage } from '../features/foundation/FocusAreaPage'
import { ArchivePage } from '../features/topics/ArchivePage'

const CreateTopicPage = lazy(() => import('../features/topics/TopicEditorPage').then(module => ({ default: module.CreateTopicPage })))
const TopicEditorPage = lazy(() => import('../features/topics/TopicEditorPage').then(module => ({ default: module.TopicEditorPage })))

function AccessGate() {
  const auth = useAuth()
  const location = useLocation()
  if (auth.isLoading) return <div className="grid min-h-screen place-items-center bg-slate-50 dark:bg-slate-950"><Spinner label="Opening your workspace…" /></div>
  if (auth.setupRequired && location.pathname !== '/setup') return <Navigate to="/setup" replace />
  if (!auth.setupRequired && !auth.owner && location.pathname !== '/login') return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (auth.owner && (location.pathname === '/login' || location.pathname === '/setup')) return <Navigate to="/" replace />

  return <Suspense fallback={<Spinner label="Opening your workspace…" />}><Routes>
    <Route path="/setup" element={<SetupPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route element={<AppShell />}>
      <Route index element={<DashboardPage />} />
      <Route path="topics" element={<TopicsPage />} />
      <Route path="topics/new" element={<CreateTopicPage />} />
      <Route path="topics/:topicId" element={<TopicEditorPage />} />
      <Route path="categories" element={<TaxonomyPage mode="categories" />} />
      <Route path="tags" element={<TaxonomyPage mode="tags" />} />
      <Route path="review" element={<FocusAreaPage area="review" />} />
      <Route path="interview" element={<FocusAreaPage area="interview" />} />
      <Route path="drawings" element={<FocusAreaPage area="drawings" />} />
      <Route path="archive" element={<ArchivePage />} />
      <Route path="settings/*" element={<SettingsPage />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></Suspense>
}

export default function App() { return <AccessGate /> }
