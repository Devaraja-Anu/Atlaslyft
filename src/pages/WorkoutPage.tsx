import { useLiveQuery } from 'dexie-react-hooks'
import { Dumbbell, Play, Zap } from 'lucide-react'
import { db, getActiveWorkout, startEmptyWorkout, startWorkoutFromRoutine } from '../db/db'
import ActiveWorkout from '../components/ActiveWorkout'
import { Btn, Card, SectionLabel } from '../components/ui'

export default function WorkoutPage() {
  const activeWorkout = useLiveQuery(() => getActiveWorkout(), [])
  const routines = useLiveQuery(() => db.routines.toArray(), []) ?? []
  const recentCompleted = useLiveQuery(
    () =>
      db.workouts
        .where('status')
        .equals('completed')
        .reverse()
        .sortBy('startedAt')
        .then((list) => list[0]),
    [],
  )

  if (activeWorkout) {
    return <ActiveWorkout workout={activeWorkout} />
  }

  return (
    <div className="min-h-dvh pb-24">
      <div className="sticky top-0 z-20 bg-[--bg]/90 backdrop-blur-xl border-b border-[--border] px-4 pt-4 pb-3">
        <h1
          className="text-4xl font-black uppercase tracking-widest leading-none"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Atlaslyft
        </h1>
      </div>

      <div className="px-4 pt-4 max-w-2xl mx-auto">
        {/* 1-Click Start Empty Workout */}
        <Btn
          variant="primary"
          size="lg"
          className="w-full py-4 text-base"
          onClick={() => void startEmptyWorkout()}
        >
          <Zap size={18} fill="currentColor" /> Start Empty Workout
        </Btn>

        {/* Quick Start Routines */}
        <SectionLabel>Quick Start Routine</SectionLabel>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {routines.map((r) => (
            <Card key={r.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-sm text-[--text] truncate">{r.name}</p>
                <p className="text-xs text-[--muted] truncate">
                  {r.exercises.length} exercises · {r.description}
                </p>
              </div>
              <Btn
                variant="secondary"
                size="sm"
                className="shrink-0"
                onClick={() => void startWorkoutFromRoutine(r.id!)}
              >
                <Play size={13} fill="currentColor" /> Start
              </Btn>
            </Card>
          ))}
        </div>

        {recentCompleted && (
          <>
            <SectionLabel>Last Session</SectionLabel>
            <Card className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[--surface2] text-[--accent]">
                <Dumbbell size={18} />
              </div>
              <div>
                <p className="text-sm font-bold text-[--text]">{recentCompleted.name}</p>
                <p className="text-xs text-[--muted]">
                  {new Date(recentCompleted.startedAt).toLocaleDateString()}
                </p>
              </div>
            </Card>
          </>
        )}
      </div>
    </div>
  )
}
