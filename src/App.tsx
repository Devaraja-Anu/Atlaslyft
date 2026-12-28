import { useEffect, useState } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { ensureSeeded } from './db/db'
import ActiveWorkoutMiniBar from './components/ActiveWorkoutMiniBar'
import BottomNav from './components/BottomNav'
import ErrorBoundary from './components/ErrorBoundary'
import HistoryPage from './pages/HistoryPage'
import ProfilePage from './pages/ProfilePage'
import ProgressPage from './pages/ProgressPage'
import RoutinesPage from './pages/RoutinesPage'
import WorkoutPage from './pages/WorkoutPage'
import { ToastProvider } from './providers/ToastProvider'

export default function App() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    ensureSeeded().then(() => setReady(true))
  }, [])

  if (!ready) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[--bg] text-[--muted] text-sm">
        Loading Atlaslyft...
      </div>
    )
  }

  return (
    <HashRouter>
      <ToastProvider>
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<WorkoutPage />} />
            <Route path="/routines" element={<RoutinesPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Routes>
        </ErrorBoundary>
        <ActiveWorkoutMiniBar />
        <BottomNav />
      </ToastProvider>
    </HashRouter>
  )
}
