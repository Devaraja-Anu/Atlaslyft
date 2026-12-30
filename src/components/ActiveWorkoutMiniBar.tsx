import { useLiveQuery } from 'dexie-react-hooks'
import { useLocation, useNavigate } from 'react-router-dom'
import { Play } from 'lucide-react'
import { calcWorkoutCompletion, getActiveWorkout, hydrateWorkout } from '../db/db'
import { useWorkoutTimer } from '../hooks/useWorkoutTimer'
import { useWorkoutUI } from '../hooks/useWorkoutUI'

export default function ActiveWorkoutMiniBar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { minimized, setMinimized, restTimer } = useWorkoutUI()

  const active = useLiveQuery(() => getActiveWorkout(), [])
  const hydrated = useLiveQuery(
    async () => (active ? hydrateWorkout(active) : undefined),
    [active?.id],
  )
  const { formatted } = useWorkoutTimer(Boolean(active), active?.startedAt)

  if (!active || (location.pathname === '/' && !minimized)) return null

  const comp = hydrated ? calcWorkoutCompletion(hydrated.exercises) : { percent: 0 }

  const handleResume = () => {
    setMinimized(false)
    if (location.pathname !== '/') {
      navigate('/')
    }
  }

  return (
    <button
      type="button"
      onClick={handleResume}
      className="fixed bottom-16 left-3 right-3 z-30 max-w-lg mx-auto bg-(--accent) p-px chamfer-tl shadow-2xl cursor-pointer text-left"
    >
      <div className="bg-(--surface2) chamfer-tl px-4 py-2.5 flex items-center justify-between border-l-[3px] border-l-(--accent)">
        <div className="min-w-0 pr-2">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-(--accent) truncate">
            Session Active · {comp.percent}%
            {restTimer.running ? ` · Rest ${restTimer.formatted}` : ''}
          </p>
          <p className="text-sm font-bold uppercase tracking-wide text-(--text) truncate">
            {active.name} ·{' '}
            <span className="font-mono text-xs text-(--muted) tabular-nums">{formatted}</span>
          </p>
        </div>
        <span className="shrink-0 inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#131415] bg-(--accent) px-3 py-1.5 chamfer-tl-sm">
          <Play size={11} fill="currentColor" /> Resume
        </span>
      </div>
    </button>
  )
}
