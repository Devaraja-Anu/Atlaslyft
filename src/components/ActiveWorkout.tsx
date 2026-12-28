import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Clock, Plus, Trash2, X } from 'lucide-react'
import {
  addExerciseToWorkout,
  addSetToExercise,
  calcAverageWorkingRPE,
  calcWorkoutCompletion,
  db,
  deleteSetAndReorder,
  discardWorkout,
  finishWorkout,
  getSettings,
  hydrateWorkout,
  removeWorkoutExercise,
  updateSet,
  updateWorkoutExercise,
} from '../db/db'
import { useRestTimer } from '../hooks/useRestTimer'
import { useToast } from '../hooks/useToast'
import { useWorkoutTimer } from '../hooks/useWorkoutTimer'
import { EQUIPMENT_LABELS, MUSCLE_LABELS, RPE_VALUES, SET_TYPE_META } from '../lib/muscles'
import type { HydratedWorkout, HydratedWorkoutExercise, SetType, Workout, WorkoutSet } from '../types'
import ExercisePickerModal from './ExercisePickerModal'
import RestTimer from './RestTimer'
import { Btn, Card } from './ui'

const SET_TYPE_ORDER: SetType[] = ['normal', 'warmup', 'drop', 'failure']
const REST_PRESETS = [60, 90, 120, 180]

export default function ActiveWorkout({ workout }: { workout: Workout }) {
  const toast = useToast()
  const restTimer = useRestTimer()
  const { formatted: elapsed } = useWorkoutTimer(true, workout.startedAt)

  const [pickerOpen, setPickerOpen] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  const settings = useLiveQuery(() => getSettings(), [])
  const unit = settings?.unit ?? 'kg'

  const hydrated = useLiveQuery<HydratedWorkout | undefined>(
    async () => {
      const w = await db.workouts.get(workout.id!)
      if (!w) return undefined
      return hydrateWorkout(w)
    },
    [workout.id],
  )

  const exercises = hydrated?.exercises ?? []
  const completion = calcWorkoutCompletion(exercises)

  const handleRename = async (name: string) => {
    await db.workouts.update(workout.id!, { name: name || 'Workout' })
  }

  const handleFinish = async () => {
    await finishWorkout(workout.id!)
    restTimer.skip()
    toast('Workout saved to History')
  }

  const handleDiscard = async () => {
    await discardWorkout(workout.id!)
    restTimer.skip()
    toast('Workout discarded')
  }

  return (
    <div className="min-h-dvh pb-36">
      {/* Sticky Header + Progress Bar */}
      <div className="sticky top-0 z-20 bg-[--bg]/95 backdrop-blur-xl border-b border-[--border] px-4 pt-3 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <input
              defaultValue={workout.name}
              onBlur={(e) => void handleRename(e.target.value.trim())}
              className="w-full bg-transparent text-2xl font-black uppercase tracking-wide text-[--text] focus:outline-none focus:border-b focus:border-[--accent]"
              style={{ fontFamily: 'var(--font-display)' }}
              aria-label="Workout name"
            />
            <div className="flex items-center gap-3 text-xs text-[--muted] mt-0.5">
              <span className="font-mono text-[--accent] font-bold">{elapsed}</span>
              <span>
                {completion.completedSets}/{completion.totalSets} sets ({completion.percent}%)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Btn variant="danger" size="sm" onClick={() => setConfirmDiscard(true)}>
              Discard
            </Btn>
            <Btn variant="primary" size="sm" onClick={handleFinish}>
              Finish
            </Btn>
          </div>
        </div>

        {/* Workout Completion Progress Bar */}
        <div className="mt-2.5 h-1.5 w-full bg-[--surface2] rounded-full overflow-hidden">
          <div
            className="h-full bg-[--accent] transition-all duration-300"
            style={{ width: `${completion.percent}%` }}
          />
        </div>

        {confirmDiscard && (
          <div className="mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-2">
            <span className="text-xs text-rose-300 font-medium">Discard this workout?</span>
            <div className="flex gap-2">
              <Btn variant="ghost" size="sm" onClick={() => setConfirmDiscard(false)}>
                Cancel
              </Btn>
              <Btn variant="danger" size="sm" onClick={handleDiscard}>
                Confirm
              </Btn>
            </div>
          </div>
        )}
      </div>

      {/* Exercise Cards */}
      <div className="px-4 pt-4 flex flex-col gap-4 max-w-2xl mx-auto">
        {exercises.map((we) => (
          <WorkoutExerciseCard
            key={we.id}
            we={we}
            unit={unit}
            onSetCompleted={() => restTimer.start(we.restSeconds)}
          />
        ))}

        <Btn
          variant="secondary"
          size="lg"
          className="w-full"
          onClick={() => setPickerOpen(true)}
        >
          <Plus size={18} /> Add Exercise
        </Btn>
      </div>

      <ExercisePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={async (ex) => {
          await addExerciseToWorkout(workout.id!, ex.id!, 1)
        }}
      />

      <RestTimer timer={restTimer} />
    </div>
  )
}

function WorkoutExerciseCard({
  we,
  unit,
  onSetCompleted,
}: {
  we: HydratedWorkoutExercise
  unit: string
  onSetCompleted: () => void
}) {
  const avgRpe = calcAverageWorkingRPE(we.sets)

  const cycleRest = async () => {
    const idx = REST_PRESETS.indexOf(we.restSeconds)
    const next = REST_PRESETS[(idx + 1) % REST_PRESETS.length]
    await updateWorkoutExercise(we.id!, { restSeconds: next })
  }

  return (
    <Card className="p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[--text] leading-snug">{we.exercise.name}</h3>
          <p className="text-xs text-[--muted]">
            {MUSCLE_LABELS[we.exercise.primaryMuscle]} · {EQUIPMENT_LABELS[we.exercise.equipment]}
            {avgRpe !== null && (
              <span className="ml-2 text-[--accent] font-semibold">Avg RPE {avgRpe}</span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={cycleRest}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[--surface2] text-xs font-mono text-[--muted] hover:text-[--text] cursor-pointer"
            title="Tap to change rest timer for this exercise"
          >
            <Clock size={12} /> {we.restSeconds}s
          </button>
          <button
            type="button"
            onClick={() => void removeWorkoutExercise(we.id!)}
            className="p-1.5 rounded-lg text-[--muted] hover:text-rose-400 cursor-pointer"
            title="Remove exercise"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Per-exercise short note (max 160 chars) */}
      <input
        defaultValue={we.notes}
        maxLength={160}
        onBlur={(e) => void updateWorkoutExercise(we.id!, { notes: e.target.value })}
        placeholder="Add exercise note (max 160 chars)..."
        className="mt-2 w-full bg-[--surface2]/60 border border-[--border] rounded-lg px-2.5 py-1.5 text-xs text-[--text] placeholder:text-[--muted]/60 focus:outline-none focus:border-[--accent]"
      />

      {/* Sets Table Header */}
      <div className="grid grid-cols-[36px_1fr_68px_60px_54px_38px_28px] gap-1.5 items-center mt-3 mb-1 px-1 text-[10px] font-bold uppercase tracking-wider text-[--muted]">
        <span>Set</span>
        <span>Previous</span>
        <span className="text-center">{unit}</span>
        <span className="text-center">Reps</span>
        <span className="text-center">RPE</span>
        <span className="text-center">Done</span>
        <span />
      </div>

      <div className="flex flex-col gap-1.5">
        {we.sets.map((s, idx) => (
          <SetRow
            key={s.id}
            set={s}
            index={idx}
            previousSet={we.previousSets[idx]}
            onCompleted={onSetCompleted}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={() => void addSetToExercise(we.id!)}
        className="mt-2.5 w-full py-1.5 rounded-xl bg-[--surface2] hover:bg-white/10 text-xs font-semibold text-[--muted] hover:text-[--text] flex items-center justify-center gap-1 cursor-pointer"
      >
        <Plus size={14} /> Add Set
      </button>
    </Card>
  )
}

function SetRow({
  set,
  index,
  previousSet,
  onCompleted,
}: {
  set: WorkoutSet
  index: number
  previousSet?: WorkoutSet
  onCompleted: () => void
}) {
  const meta = SET_TYPE_META[set.type]

  const cycleType = async () => {
    const next = SET_TYPE_ORDER[(SET_TYPE_ORDER.indexOf(set.type) + 1) % SET_TYPE_ORDER.length]
    await updateSet(set.id!, { type: next })
  }

  const toggleComplete = async () => {
    const next = !set.completed
    await updateSet(set.id!, { completed: next })
    if (next) onCompleted()
  }

  const prevLabel =
    previousSet && (previousSet.weight != null || previousSet.reps != null)
      ? `${previousSet.weight ?? 0} × ${previousSet.reps ?? 0}`
      : '—'

  return (
    <div
      className={`grid grid-cols-[36px_1fr_68px_60px_54px_38px_28px] gap-1.5 items-center rounded-xl px-1 py-1 transition-colors ${
        set.completed ? 'bg-[--accent]/10' : 'bg-[--surface2]/40'
      }`}
    >
      <button
        type="button"
        onClick={cycleType}
        title={`Set type: ${meta.label} (tap to change)`}
        className={`h-8 rounded-lg bg-[--surface2] text-xs font-bold flex items-center justify-center cursor-pointer ${meta.colorClass}`}
      >
        {meta.short || index + 1}
      </button>

      <span className="text-xs font-mono text-[--muted] truncate px-1">{prevLabel}</span>

      <input
        type="number"
        step="0.5"
        inputMode="decimal"
        defaultValue={set.weight ?? ''}
        placeholder={previousSet?.weight != null ? String(previousSet.weight) : '0'}
        onBlur={(e) => {
          const val = e.target.value.trim()
          void updateSet(set.id!, { weight: val === '' ? null : parseFloat(val) })
        }}
        className="h-8 w-full bg-[--surface2] border border-[--border] rounded-lg text-center text-sm font-mono text-[--text] focus:outline-none focus:border-[--accent]"
      />

      <input
        type="number"
        inputMode="numeric"
        defaultValue={set.reps ?? ''}
        placeholder={previousSet?.reps != null ? String(previousSet.reps) : '0'}
        onBlur={(e) => {
          const val = e.target.value.trim()
          void updateSet(set.id!, { reps: val === '' ? null : parseInt(val, 10) })
        }}
        className="h-8 w-full bg-[--surface2] border border-[--border] rounded-lg text-center text-sm font-mono text-[--text] focus:outline-none focus:border-[--accent]"
      />

      <select
        value={set.rpe ?? ''}
        onChange={(e) => {
          const v = e.target.value
          void updateSet(set.id!, { rpe: v === '' ? null : parseFloat(v) })
        }}
        aria-label="RPE"
        className="h-8 w-full bg-[--surface2] border border-[--border] rounded-lg text-center text-xs font-mono text-[--text] focus:outline-none focus:border-[--accent]"
      >
        <option value="">—</option>
        {RPE_VALUES.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={toggleComplete}
        aria-label="Complete set"
        className={`h-8 w-full rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
          set.completed
            ? 'bg-[--accent] text-[#080810]'
            : 'bg-[--surface2] text-[--muted] hover:text-[--text]'
        }`}
      >
        <Check size={15} strokeWidth={2.8} />
      </button>

      <button
        type="button"
        onClick={() => void deleteSetAndReorder(set.id!)}
        aria-label="Delete set"
        className="h-8 flex items-center justify-center text-[--muted] hover:text-rose-400 cursor-pointer"
      >
        <Trash2 size={13} />
      </button>
    </div>
  )
}
