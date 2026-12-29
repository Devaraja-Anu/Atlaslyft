import { useLiveQuery } from 'dexie-react-hooks'
import { Dumbbell, Play, Zap } from 'lucide-react'
import { db, getActiveWorkout, startEmptyWorkout, startWorkoutFromRoutine } from '../db/db'
import ActiveWorkout from '../components/ActiveWorkout'
import { Btn, Card, CrosshairDivider, SectionLabel, TelemetryHeader } from '../components/ui'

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
      <TelemetryHeader
        eyebrow="ATLASLYFT / TRAINING SYSTEM"
        rightTag="SYS // READY"
        title="Workout"
        subtitle={`${routines.length} PROGRAMS LOADED`}
      />

      <div className="px-4 pt-4 max-w-2xl mx-auto">
        {/* 1-Click Start Empty Workout */}
        <Btn
          variant="primary"
          size="lg"
          className="w-full py-4 text-sm font-mono"
          onClick={() => void startEmptyWorkout()}
        >
          <Zap size={16} fill="currentColor" /> Start Empty Workout
        </Btn>

        <CrosshairDivider className="mt-5" />

        {/* Quick Start Routines */}
        <SectionLabel>Quick Start Routine</SectionLabel>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {routines.map((r, idx) => (
            <Card key={r.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-(--accent) font-bold">
                  PRG {String(idx + 1).padStart(2, '0')}
                </p>
                <p className="font-bold text-sm uppercase tracking-wide text-(--text) truncate">
                  {r.name}
                </p>
                <p className="font-mono text-[10px] text-(--muted) truncate mt-0.5">
                  {r.exercises.length} EXERCISES · {r.description}
                </p>
              </div>
              <Btn
                variant="secondary"
                size="sm"
                className="shrink-0"
                onClick={() => void startWorkoutFromRoutine(r.id!)}
              >
                <Play size={12} fill="currentColor" /> Start
              </Btn>
            </Card>
          ))}
        </div>

        {recentCompleted && (
          <>
            <SectionLabel>Last Session</SectionLabel>
            <Card accentLeft className="flex items-center gap-3">
              <div className="p-2.5 bg-(--surface2) border border-(--border) text-(--accent)">
                <Dumbbell size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold uppercase tracking-wide text-(--text) truncate">
                  {recentCompleted.name}
                </p>
                <p className="font-mono text-[11px] text-(--muted) tabular-nums">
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
