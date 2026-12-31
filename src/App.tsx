import { lazy, Suspense, useEffect, useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ensureSeeded } from './db/db'
import ActiveWorkoutMiniBar from './components/ActiveWorkoutMiniBar'
import BottomNav from './components/BottomNav'
import ErrorBoundary from './components/ErrorBoundary'
import UpdatePrompt from './components/UpdatePrompt'
import { ToastProvider } from './providers/ToastProvider'
import { WorkoutUIProvider } from './providers/WorkoutUIProvider'

const WorkoutPage = lazy(() => import('./pages/WorkoutPage'))
const HistoryPage = lazy(() => import('./pages/HistoryPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))

function PageFallback() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-(--bg) text-(--muted) text-sm">
      Loading...
    </div>
  )
}

export default function App() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    ensureSeeded().then(() => setReady(true))
  }, [])

  if (!ready) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-(--bg) text-(--muted) text-sm">
        Loading Atlaslyft...
      </div>
    )
  }

  return (
    <HashRouter>
      <ToastProvider>
        <WorkoutUIProvider>
          <ErrorBoundary>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<WorkoutPage />} />
                <Route path="/routines" element={<Navigate to="/" replace />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/progress" element={<Navigate to="/profile/stats" replace />} />
                <Route path="/profile/*" element={<ProfilePage />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
          <ActiveWorkoutMiniBar />
          <UpdatePrompt />
          <BottomNav />
        </WorkoutUIProvider>
      </ToastProvider>
    </HashRouter>
  )
}
