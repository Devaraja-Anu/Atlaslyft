import { lazy, Suspense, useEffect, useState } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { ensureSeeded } from './db/db'
import ActiveWorkoutMiniBar from './components/ActiveWorkoutMiniBar'
import BottomNav from './components/BottomNav'
import ErrorBoundary from './components/ErrorBoundary'
import { ToastProvider } from './providers/ToastProvider'

const WorkoutPage = lazy(() => import('./pages/WorkoutPage'))
const RoutinesPage = lazy(() => import('./pages/RoutinesPage'))
const HistoryPage = lazy(() => import('./pages/HistoryPage'))
const ProgressPage = lazy(() => import('./pages/ProgressPage'))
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
        <ErrorBoundary>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<WorkoutPage />} />
              <Route path="/routines" element={<RoutinesPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/progress" element={<ProgressPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
        <ActiveWorkoutMiniBar />
        <BottomNav />
      </ToastProvider>
    </HashRouter>
  )
}
