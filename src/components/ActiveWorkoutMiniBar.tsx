import { useLiveQuery } from 'dexie-react-hooks'
import { useLocation, useNavigate } from 'react-router-dom'
import { Play } from 'lucide-react'
import { calcWorkoutCompletion, getActiveWorkout, hydrateWorkout } from '../db/db'
import { useWorkoutTimer } from '../hooks/useWorkoutTimer'

export default function ActiveWorkoutMiniBar() {
  const location = useLocation()
  const navigate = useNavigate()

  const active = useLiveQuery(() => getActiveWorkout(), [])
  const hydrated = useLiveQuery(
    async () => (active ? hydrateWorkout(active) : undefined),
    [active?.id],
  )
  const { formatted } = useWorkoutTimer(Boolean(active), active?.startedAt)

  if (!active || location.pathname === '/') return null

  const comp = hydrated ? calcWorkoutCompletion(hydrated.exercises) : { percent: 0 }

  return (
    <button
      type="button"
      onClick={() => navigate('/')}
      className="fixed bottom-16 left-3 right-3 z-30 max-w-lg mx-auto bg-[--surface2] border border-[--accent]/40 rounded-2xl px-4 py-2.5 flex items-center justify-between shadow-2xl cursor-pointer"
    >
      <div className="text-left">
        <p className="text-xs font-bold uppercase tracking-wider text-[--accent]">
          Workout In Progress · {comp.percent}%
        </p>
        <p className="text-sm font-semibold text-[--text]">
          {active.name} · <span className="font-mono text-xs text-[--muted]">{formatted}</span>
        </p>
      </div>
      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#080810] bg-[--accent] px-3 py-1.5 rounded-xl">
        <Play size={12} fill="currentColor" /> Resume
      </span>
    </button>
  )
}
