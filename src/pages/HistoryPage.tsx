import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { format } from 'date-fns'
import { AnimatePresence, motion } from 'framer-motion'
import { Calendar, ChevronDown, ChevronUp, Clock, Dumbbell, Trophy } from 'lucide-react'
import {
  calcAverageWorkingRPE,
  calcSetVolume,
  evaluateWorkoutPRs,
  getCompletedWorkoutsHydrated,
  getSettings,
} from '../db/db'
import { Card, EmptyState, TelemetryHeader } from '../components/ui'
import type { HydratedWorkout } from '../types'

export default function HistoryPage() {
  const settings = useLiveQuery(() => getSettings(), [])
  const unit = settings?.unit ?? 'kg'

  const workoutsQuery = useLiveQuery(() => getCompletedWorkoutsHydrated(), [])

  const workouts = useMemo(() => workoutsQuery ?? [], [workoutsQuery])
  const prSetsByWorkout = useMemo(() => evaluateWorkoutPRs(workouts), [workouts])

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
          workouts.map((w) => (
            <HistoryCard
              key={w.id}
              workout={w}
              unit={unit}
              prSetIds={prSetsByWorkout.get(w.id!) ?? EMPTY_SET}
            />
          ))
        )}
      </div>
    </div>
  )
}

const EMPTY_SET = new Set<number>()

function HistoryCard({
  workout,
  unit,
  prSetIds,
}: {
  workout: HydratedWorkout
  unit: string
  prSetIds: Set<number>
}) {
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
            {prSetIds.size > 0 && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs bg-(--accent)/15 border border-(--accent)/40 text-(--accent) font-bold">
                <Trophy size={10} /> {prSetIds.size} PR{prSetIds.size > 1 ? 's' : ''}
              </span>
            )}
            {workout.rating && (
              <span className="px-1.5 py-0.5 rounded-xs bg-(--surface-2) border border-(--border) text-(--muted) uppercase">
                {workout.rating}
              </span>
            )}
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
                      {completed.map((s, idx) => {
                        const isPR = s.id != null && prSetIds.has(s.id)
                        return (
                          <span
                            key={s.id}
                            className={`inline-flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded-xs tabular-nums border ${
                              isPR
                                ? 'bg-(--accent-dim) border-(--accent)/60 text-(--text)'
                                : 'bg-(--surface2) border-(--border) text-(--text)'
                            }`}
                          >
                            {idx + 1}: {s.weight ?? 0}
                            {unit} × {s.reps ?? 0}
                            {s.rpe ? ` @${s.rpe}` : ''}
                            {isPR && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-(--accent) ml-0.5">
                                <Trophy size={9} /> PR
                              </span>
                            )}
                          </span>
                        )
                      })}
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
