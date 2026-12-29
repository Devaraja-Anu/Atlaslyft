import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { format } from 'date-fns'
import { AnimatePresence, motion } from 'framer-motion'
import { Calendar, ChevronDown, ChevronUp, Clock, Dumbbell } from 'lucide-react'
import {
  calcAverageWorkingRPE,
  calcSetVolume,
  db,
  deletedExerciseFallback,
  getSettings,
} from '../db/db'
import { Card, EmptyState, TelemetryHeader } from '../components/ui'
import type { Exercise, HydratedWorkout, HydratedWorkoutExercise, WorkoutSet } from '../types'

export default function HistoryPage() {
  const settings = useLiveQuery(() => getSettings(), [])
  const unit = settings?.unit ?? 'kg'

  const workouts = useLiveQuery<HydratedWorkout[]>(async () => {
    const completed = await db.workouts.where('status').equals('completed').toArray()
    if (completed.length === 0) return []
    completed.sort((a, b) => b.startedAt - a.startedAt)

    const wIds = completed.map((w) => w.id!).filter(Boolean)
    const wes = await db.workoutExercises.where('workoutId').anyOf(wIds).toArray()
    const weIds = wes.map((we) => we.id!).filter(Boolean)
    const exIds = [...new Set(wes.map((we) => we.exerciseId))]

    const [exList, allSets] = await Promise.all([
      exIds.length ? db.exercises.bulkGet(exIds) : Promise.resolve([]),
      weIds.length ? db.sets.where('workoutExerciseId').anyOf(weIds).toArray() : Promise.resolve([]),
    ])

    const exMap = new Map<number, Exercise>()
    for (const ex of exList) {
      if (ex?.id != null) exMap.set(ex.id, ex)
    }

    const setsByWe = new Map<number, WorkoutSet[]>()
    for (const s of allSets) {
      const arr = setsByWe.get(s.workoutExerciseId)
      if (arr) arr.push(s)
      else setsByWe.set(s.workoutExerciseId, [s])
    }

    const wesByW = new Map<number, HydratedWorkoutExercise[]>()
    for (const we of wes) {
      const hydrated: HydratedWorkoutExercise = {
        ...we,
        exercise: exMap.get(we.exerciseId) ?? deletedExerciseFallback(we.exerciseId),
        sets: (setsByWe.get(we.id!) ?? []).sort((a, b) => a.order - b.order),
        previousSets: [],
      }
      const arr = wesByW.get(we.workoutId)
      if (arr) arr.push(hydrated)
      else wesByW.set(we.workoutId, [hydrated])
    }

    return completed.map((w) => ({
      ...w,
      exercises: (wesByW.get(w.id!) ?? []).sort((a, b) => a.order - b.order),
    }))
  }, []) ?? []

  return (
    <div className="min-h-dvh pb-28">
      <TelemetryHeader
        eyebrow="ATLASLYFT / ARCHIVE"
        rightTag={`LOGS // ${String(workouts.length).padStart(3, '0')}`}
        title="History"
      />

      <div className="px-4 pt-4 max-w-2xl mx-auto flex flex-col gap-3">
        {workouts.length === 0 ? (
          <EmptyState
            icon={<Calendar size={28} />}
            title="No completed workouts"
            subtitle="Start a workout from the Workout tab and tap Finish to save it here."
          />
        ) : (
          workouts.map((w) => <HistoryCard key={w.id} workout={w} unit={unit} />)
        )}
      </div>
    </div>
  )
}

function HistoryCard({ workout, unit }: { workout: HydratedWorkout; unit: string }) {
  const [open, setOpen] = useState(false)

  const durationMin = workout.finishedAt
    ? Math.max(1, Math.round((workout.finishedAt - workout.startedAt) / 60000))
    : 0
  const totalVol = workout.exercises.reduce(
    (sum, ex) => sum + ex.sets.reduce((s, set) => s + calcSetVolume(set), 0),
    0,
  )

  return (
    <Card>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between text-left cursor-pointer"
      >
        <div>
          <p className="font-bold text-base uppercase tracking-wide text-(--text)">
            {workout.name}
          </p>
          <div className="flex items-center gap-3 font-mono text-[11px] text-(--muted) mt-0.5 tabular-nums">
            <span>{format(workout.startedAt, 'EEE, MMM d')}</span>
            <span className="inline-flex items-center gap-1">
              <Clock size={11} /> {durationMin}m
            </span>
            <span className="inline-flex items-center gap-1">
              <Dumbbell size={11} /> {Math.round(totalVol).toLocaleString()} {unit}
            </span>
          </div>
        </div>
        {open ? <ChevronUp size={18} className="text-(--muted)" /> : <ChevronDown size={18} className="text-(--muted)" />}
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="mt-3 pt-3 border-t border-(--border) flex flex-col gap-3">
              {workout.exercises.map((ex) => {
                const completed = ex.sets.filter((s) => s.completed)
                const avgRpe = calcAverageWorkingRPE(ex.sets)
                return (
                  <div key={ex.id}>
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-(--text)">{ex.exercise.name}</p>
                      {avgRpe !== null && (
                        <span className="text-xs font-mono text-(--accent)">Avg RPE {avgRpe}</span>
                      )}
                    </div>
                    {ex.notes && <p className="text-xs text-(--muted) italic mt-0.5">{ex.notes}</p>}
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {completed.map((s, idx) => (
                        <span
                          key={s.id}
                          className="text-xs font-mono bg-(--surface2) border border-(--border) px-2 py-0.5 rounded-xs text-(--text) tabular-nums"
                        >
                          {idx + 1}: {s.weight ?? 0}
                          {unit} × {s.reps ?? 0}
                          {s.rpe ? ` @${s.rpe}` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  )
}
