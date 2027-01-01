import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatePresence, motion, Reorder, useDragControls } from 'framer-motion'
import { Check, ChevronDown, Clock, GripVertical, Plus, Trophy, X } from 'lucide-react'
import {
  addExerciseToWorkout,
  addSetToExercise,
  buildRoutineExercisesFromWorkout,
  calcAverageWorkingRPE,
  calcE1RM,
  calcWorkoutCompletion,
  computeWorkoutSummary,
  db,
  deleteSetAndReorder,
  discardWorkout,
  doesSetBeatPR,
  findWorkoutExercisePRSetId,
  finishWorkout,
  getPostWorkoutContext,
  getSettings,
  hasRoutineChanged,
  hydrateWorkout,
  removeWorkoutExercise,
  reorderWorkoutExercises,
  updatePRBaseline,
  updateSet,
  updateWorkoutExercise,
} from '../db/db'
import { useToast } from '../hooks/useToast'
import { useWorkoutTimer } from '../hooks/useWorkoutTimer'
import { useWorkoutUI } from '../hooks/useWorkoutUI'
import { EQUIPMENT_LABELS, MUSCLE_LABELS, RPE_VALUES, SET_TYPE_META } from '../lib/muscles'
import type { HydratedWorkout, HydratedWorkoutExercise, SetType, Workout, WorkoutSet } from '../types'
import ExercisePickerModal from './ExercisePickerModal'
import RestTimer from './RestTimer'
import { Btn, Card, ConfirmDialog, CrosshairDivider, Sheet, TelemetryHeader } from './ui'

const SET_TYPE_ORDER: SetType[] = ['normal', 'warmup', 'drop', 'failure']
const REST_PRESETS = [60, 90, 120, 180]

export default function ActiveWorkout({ workout }: { workout: Workout }) {
  const toast = useToast()
  const { restTimer, setMinimized, promptRoutineUpdate, showWorkoutSummary } = useWorkoutUI()
  const { formatted: elapsed } = useWorkoutTimer(true, workout.startedAt)

  const [pickerOpen, setPickerOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<'finish' | 'discard' | null>(null)
  const [exerciseToRemove, setExerciseToRemove] = useState<HydratedWorkoutExercise | null>(null)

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

  const exercises = useMemo(() => hydrated?.exercises ?? [], [hydrated?.exercises])
  const [dragExerciseOrder, setDragExerciseOrder] = useState<number[] | null>(null)
  const latestExerciseOrderRef = useRef<number[] | null>(null)

  const displayedExercises = useMemo(() => {
    if (!dragExerciseOrder) return exercises
    const byId = new Map(exercises.map((e) => [e.id!, e]))
    const ordered = dragExerciseOrder
      .map((id) => byId.get(id))
      .filter((e): e is HydratedWorkoutExercise => e !== undefined)
    for (const e of exercises) {
      if (!dragExerciseOrder.includes(e.id!)) ordered.push(e)
    }
    return ordered
  }, [exercises, dragExerciseOrder])

  const completion = calcWorkoutCompletion(exercises)
  const logCode = `LOG ${String(workout.id ?? 1).padStart(3, '0')}`

  const handleRename = async (name: string) => {
    await db.workouts.update(workout.id!, { name: name || 'Workout' })
  }

  const handleFinish = async () => {
    let routineUpdatePayload: {
      routineId: number
      routineName: string
      exercises: ReturnType<typeof buildRoutineExercisesFromWorkout>
    } | null = null

    if (workout.routineId != null) {
      const routine = await db.routines.get(workout.routineId)
      if (routine && hasRoutineChanged(routine, exercises)) {
        routineUpdatePayload = {
          routineId: routine.id!,
          routineName: routine.name,
          exercises: buildRoutineExercisesFromWorkout(exercises, routine),
        }
      }
    }

    const finishedAt = await finishWorkout(workout.id!)
    const context = await getPostWorkoutContext(workout)
    const summary = computeWorkoutSummary({
      workout,
      exercises,
      finishedAt,
      totalWorkoutsCompleted: context.totalWorkoutsCompleted,
      weeklyStreak: context.weeklyStreak,
      workoutsThisWeek: context.workoutsThisWeek,
      previousSessionVolume: context.previousSessionVolume,
      unit,
    })

    restTimer.skip()
    setMinimized(false)
    toast('Workout saved to History')
    showWorkoutSummary(summary)

    if (routineUpdatePayload) {
      promptRoutineUpdate(routineUpdatePayload)
    }
  }

  const handleDiscard = async () => {
    await discardWorkout(workout.id!)
    restTimer.skip()
    setMinimized(false)
    toast('Workout discarded')
  }

  return (
    <div className="min-h-dvh pb-36">
      <TelemetryHeader
        eyebrow="ATLASLYFT / ACTIVE SESSION"
        rightTag={logCode}
        title={
          <input
            defaultValue={workout.name}
            onBlur={(e) => void handleRename(e.target.value.trim())}
            className="w-full bg-transparent text-3xl font-black uppercase tracking-wider leading-none text-(--text) focus:outline-none focus:border-b focus:border-(--accent)"
            style={{ fontFamily: 'var(--font-display)' }}
            aria-label="Workout name"
          />
        }
        subtitle={`STRENGTH // ${exercises.length} EXERCISES`}
        rightSlot={
          <div className="flex items-center gap-2">
            <div className="border border-(--border) bg-(--surface) px-2.5 py-1 text-right">
              <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-(--muted)">
                Elapsed
              </div>
              <div className="font-mono text-sm font-bold text-(--text) tabular-nums">
                {elapsed}
              </div>
            </div>
            <Btn
              variant="ghost"
              size="icon"
              onClick={() => setMinimized(true)}
              title="Minimize workout"
              aria-label="Minimize workout"
            >
              <ChevronDown size={18} />
            </Btn>
          </div>
        }
      >
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex-1">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] mb-1.5">
              <span className="text-(--muted)">Session Progress</span>
              <span className="text-(--text) tabular-nums">
                {String(completion.completedSets).padStart(2, '0')} /{' '}
                {String(completion.totalSets).padStart(2, '0')} SETS ({completion.percent}%)
              </span>
            </div>
            <div className="h-1.5 w-full bg-(--surface2) overflow-hidden">
              <div
                className="h-full bg-(--accent) transition-all duration-300"
                style={{ width: `${completion.percent}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 pl-2">
            <Btn variant="danger" size="sm" onClick={() => setConfirmAction('discard')}>
              Discard
            </Btn>
            <Btn variant="primary" size="sm" onClick={() => setConfirmAction('finish')}>
              Finish
            </Btn>
          </div>
        </div>
      </TelemetryHeader>

      {/* Exercise Cards */}
      <div className="px-3 sm:px-4 pt-4 flex flex-col gap-4 max-w-2xl mx-auto">
        <Reorder.Group
          as="div"
          axis="y"
          values={displayedExercises}
          onReorder={(next) => {
            const ids = next.map((e) => e.id!)
            latestExerciseOrderRef.current = ids
            setDragExerciseOrder(ids)
          }}
          className="flex flex-col gap-4"
        >
          {displayedExercises.map((we, idx) => (
            <WorkoutExerciseCard
              key={we.id}
              we={we}
              index={idx}
              unit={unit}
              onSetCompleted={(completedSet) => {
                restTimer.start(we.restSeconds)
                if (we.previousPR?.hasHistory) {
                  const sessionBaseline = updatePRBaseline(
                    we.previousPR,
                    we.sets.filter((s) => s.id !== completedSet.id),
                  )
                  if (doesSetBeatPR(completedSet, sessionBaseline)) {
                    const w = completedSet.weight ?? 0
                    const r = completedSet.reps ?? 0
                    const detail =
                      w > 0
                        ? `${calcE1RM(w, r)} ${unit} e1RM`
                        : `${r} reps`
                    toast(`NEW PR · ${we.exercise.name} (${detail})`)
                  }
                }
              }}
              onRemove={() => setExerciseToRemove(we)}
              onDragEnd={async () => {
                const ids = latestExerciseOrderRef.current
                if (ids) {
                  await reorderWorkoutExercises(ids)
                }
                latestExerciseOrderRef.current = null
                setDragExerciseOrder(null)
              }}
            />
          ))}
        </Reorder.Group>

        <CrosshairDivider className="my-1" />

        <Btn variant="secondary" size="lg" className="w-full" onClick={() => setPickerOpen(true)}>
          <Plus size={16} /> Add Exercise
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

      <ConfirmDialog
        open={confirmAction === 'finish'}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => void handleFinish()}
        title="Finish Workout?"
        message={
          completion.completedSets > 0
            ? `Save this session (${completion.completedSets}/${completion.totalSets} sets completed) to History?`
            : 'No sets are marked completed yet. Save this workout to History anyway?'
        }
        confirmLabel="Finish Workout"
        variant="primary"
      />

      <ConfirmDialog
        open={confirmAction === 'discard'}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => void handleDiscard()}
        title="Discard Workout?"
        message="All logged sets and notes in this active session will be permanently deleted."
        confirmLabel="Discard Workout"
        variant="danger"
      />

      <ConfirmDialog
        open={exerciseToRemove !== null}
        onClose={() => setExerciseToRemove(null)}
        onConfirm={() => {
          if (exerciseToRemove?.id) {
            void removeWorkoutExercise(exerciseToRemove.id)
          }
          setExerciseToRemove(null)
        }}
        title="Remove Exercise?"
        message={`Remove ${exerciseToRemove?.exercise.name ?? 'this exercise'} and its ${exerciseToRemove?.sets.length ?? 0} set(s) from this session?`}
        confirmLabel="Remove Exercise"
        variant="danger"
      />
    </div>
  )
}

function useGrabHighlight() {
  const [isGrabbed, setIsGrabbed] = useState(false)

  useEffect(() => {
    if (!isGrabbed) return
    const release = () => setIsGrabbed(false)
    window.addEventListener('pointerup', release, { once: true })
    window.addEventListener('pointercancel', release, { once: true })
    return () => {
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
    }
  }, [isGrabbed])

  return [isGrabbed, setIsGrabbed] as const
}

function WorkoutExerciseCard({
  we,
  index,
  unit,
  onSetCompleted,
  onRemove,
  onDragEnd,
}: {
  we: HydratedWorkoutExercise
  index: number
  unit: string
  onSetCompleted: (completedSet: WorkoutSet) => void
  onRemove: () => void
  onDragEnd: () => void
}) {
  const dragControls = useDragControls()
  const [isGrabbed, setIsGrabbed] = useGrabHighlight()

  const avgRpe = calcAverageWorkingRPE(we.sets)
  const prSetId = findWorkoutExercisePRSetId(we.sets, we.previousPR)

  const cycleRest = async () => {
    const idx = REST_PRESETS.indexOf(we.restSeconds)
    const next = REST_PRESETS[(idx + 1) % REST_PRESETS.length]
    await updateWorkoutExercise(we.id!, { restSeconds: next })
  }

  return (
    <Reorder.Item
      as="div"
      value={we}
      dragListener={false}
      dragControls={dragControls}
      onDragEnd={() => {
        setIsGrabbed(false)
        onDragEnd()
      }}
      whileDrag={{
        scale: 1.01,
        zIndex: 30,
        boxShadow: '0 12px 32px rgba(241,90,41,0.18), 0 12px 32px rgba(0,0,0,0.5)',
      }}
      className="relative"
    >
      <Card
        className={`p-2.5 sm:p-3.5 transition-colors ${
          isGrabbed ? 'bg-[rgba(241,90,41,0.14)] ring-1 ring-(--accent)/60' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div
            onPointerDown={(e) => {
              e.stopPropagation()
              setIsGrabbed(true)
              dragControls.start(e)
            }}
            aria-label="Drag to reorder exercise"
            title="Drag to reorder exercise"
            className="flex items-start gap-2 min-w-0 flex-1 touch-none select-none cursor-grab active:cursor-grabbing"
          >
            <span
              className={`p-1 -ml-1 mt-0.5 shrink-0 transition-colors ${
                isGrabbed ? 'text-(--accent)' : 'text-(--muted)'
              }`}
            >
              <GripVertical size={16} />
            </span>
            <span className="font-mono text-xs font-bold text-(--accent) pt-1 shrink-0 tabular-nums">
              {String(index + 1).padStart(2, '0')}
            </span>
            <div className="min-w-0">
              <h3
                className="text-xl font-black uppercase tracking-wide text-(--text) leading-tight truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {we.exercise.name}
              </h3>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-(--muted) mt-0.5">
                {EQUIPMENT_LABELS[we.exercise.equipment]} / {MUSCLE_LABELS[we.exercise.primaryMuscle]}
                {we.previousPR?.hasHistory && (we.previousPR.bestE1RM > 0 || we.previousPR.bestRepsAtZeroWeight > 0) && (
                  <span className="ml-2 text-(--text)">
                    · PR{' '}
                    {we.previousPR.bestE1RM > 0
                      ? `${we.previousPR.bestE1RM} ${unit}`
                      : `${we.previousPR.bestRepsAtZeroWeight}r`}
                  </span>
                )}
                {avgRpe !== null && (
                  <span className="ml-2 text-(--accent) font-bold">· AVG RPE {avgRpe}</span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={cycleRest}
              className="inline-flex items-center gap-1 px-2 py-1 bg-(--surface2) border border-(--border) rounded-xs text-[11px] font-mono text-(--muted) hover:text-(--text) cursor-pointer tabular-nums"
              title="Tap to change rest timer for this exercise"
            >
              <Clock size={11} className="text-(--accent)" /> {we.restSeconds}s
            </button>
            <button
              type="button"
              onClick={onRemove}
              className="p-1.5 rounded-xs text-(--muted) hover:text-rose-400 cursor-pointer"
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
          className="mt-2.5 w-full bg-(--surface2)/70 border border-(--border) rounded-xs px-2.5 py-1.5 text-xs text-(--text) placeholder:text-(--muted)/60 focus:outline-none focus:border-(--accent)"
        />

        <CrosshairDivider className="mt-3 mb-2" />

        {/* Sets Table Header */}
        <div className="grid grid-cols-[26px_minmax(64px,1fr)_52px_44px_42px_30px_20px] sm:grid-cols-[34px_1fr_68px_60px_54px_38px_26px] gap-1 sm:gap-1.5 items-center mb-1 px-1 sm:px-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-(--muted)">
          <span>Set</span>
          <span>Prev</span>
          <span className="text-center">{unit}</span>
          <span className="text-center">Reps</span>
          <span className="text-center">RPE</span>
          <span className="text-center">Done</span>
          <span />
        </div>

        <div className="flex flex-col gap-1">
          {we.sets.map((s, idx) => (
            <SetRow
              key={s.id}
              set={s}
              index={idx}
              previousSet={we.previousSets[idx]}
              isPR={s.id != null && s.id === prSetId}
              onCompleted={onSetCompleted}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => void addSetToExercise(we.id!)}
          className="mt-2.5 w-full p-px chamfer-tl-sm bg-(--border) hover:bg-(--accent)/60 transition-colors cursor-pointer group"
        >
          <span className="w-full py-2 bg-(--surface2) group-hover:bg-white/10 chamfer-tl-sm font-mono text-[11px] font-bold uppercase tracking-wider text-(--muted) group-hover:text-(--text) flex items-center justify-center gap-1.5 transition-colors">
            <Plus size={13} /> Add Set
          </span>
        </button>
      </Card>
    </Reorder.Item>
  )
}

function SetRow({
  set,
  index,
  previousSet,
  isPR,
  onCompleted,
}: {
  set: WorkoutSet
  index: number
  previousSet?: WorkoutSet
  isPR: boolean
  onCompleted: (completedSet: WorkoutSet) => void
}) {
  const toggleComplete = async () => {
    const next = !set.completed
    await updateSet(set.id!, { completed: next })
    if (next) onCompleted({ ...set, completed: true })
  }

  const prevLabel =
    previousSet && (previousSet.weight != null || previousSet.reps != null)
      ? `${previousSet.weight ?? 0}×${previousSet.reps ?? 0}`
      : '—'

  return (
    <div
      className={`grid grid-cols-[26px_minmax(64px,1fr)_52px_44px_42px_30px_20px] sm:grid-cols-[34px_1fr_68px_60px_54px_38px_26px] gap-1 sm:gap-1.5 items-center px-1 sm:px-1.5 py-1 transition-colors border-l-[3px] ${
        set.completed
          ? 'bg-(--accent-dim) border-l-(--accent)'
          : 'bg-(--surface2)/40 border-l-transparent'
      }`}
    >
      <SetTypePicker
        type={set.type}
        index={index}
        onChange={(type) => void updateSet(set.id!, { type })}
      />

      <span className="text-[11px] sm:text-xs font-mono text-(--muted) truncate px-0.5 sm:px-1 tabular-nums flex items-center gap-1">
        <span className="truncate">{prevLabel}</span>
        {isPR && (
          <span
            className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-xs bg-(--accent) text-[#131415] text-[9px] font-bold uppercase tracking-wider shrink-0"
            title="New Personal Record (e1RM)"
          >
            <Trophy size={9} strokeWidth={2.5} />
            PR
          </span>
        )}
      </span>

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
        className="h-8 w-full bg-(--surface2) border border-(--border) rounded-xs text-center text-sm font-mono tabular-nums text-(--text) focus:outline-none focus:border-(--accent)"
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
        className="h-8 w-full bg-(--surface2) border border-(--border) rounded-xs text-center text-sm font-mono tabular-nums text-(--text) focus:outline-none focus:border-(--accent)"
      />

      <RpePicker
        value={set.rpe}
        onChange={(rpe) => void updateSet(set.id!, { rpe })}
      />

      <button
        type="button"
        onClick={toggleComplete}
        aria-label="Complete set"
        className={`h-8 w-full rounded-xs flex items-center justify-center transition-colors cursor-pointer ${
          set.completed
            ? 'bg-(--accent) text-[#131415]'
            : 'bg-(--surface2) border border-(--border) text-(--muted) hover:text-(--text)'
        }`}
      >
        <Check size={15} strokeWidth={2.8} />
      </button>

      <button
        type="button"
        onClick={() => void deleteSetAndReorder(set.id!)}
        aria-label="Delete set"
        className="h-8 flex items-center justify-center text-(--muted) hover:text-rose-400 cursor-pointer"
      >
        <X size={14} />
      </button>
    </div>
  )
}

const SET_TYPE_DESCRIPTIONS: Record<SetType, string> = {
  normal: 'Standard working set',
  warmup: 'Lighter prep set (excluded from Avg RPE)',
  drop: 'Reduced weight immediately after a set',
  failure: 'Trained to muscular failure',
}

function SetTypePicker({
  type,
  index,
  onChange,
}: {
  type: SetType
  index: number
  onChange: (type: SetType) => void
}) {
  const [open, setOpen] = useState(false)
  const meta = SET_TYPE_META[type]

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={`Set type: ${meta.label} (tap to change)`}
        className={`h-8 rounded-xs bg-(--surface2) border border-(--border) text-[11px] sm:text-xs font-mono font-bold flex items-center justify-center cursor-pointer tabular-nums hover:border-(--accent)/60 ${meta.colorClass}`}
      >
        {meta.short || String(index + 1).padStart(2, '0')}
      </button>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={`Set ${String(index + 1).padStart(2, '0')} Type`}
      >
        <div className="flex flex-col gap-2">
          {SET_TYPE_ORDER.map((opt) => {
            const m = SET_TYPE_META[opt]
            const isSelected = type === opt
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onChange(opt)
                  setOpen(false)
                }}
                className={`w-full p-px chamfer-tl-sm text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-(--accent)'
                    : 'bg-(--border) hover:bg-(--accent)/60'
                }`}
              >
                <span
                  className={`w-full flex items-center gap-3 p-3 chamfer-tl-sm transition-colors ${
                    isSelected ? 'bg-(--surface2)' : 'bg-(--surface2)'
                  }`}
                >
                  {isSelected && (
                    <span className="sr-only">Selected: </span>
                  )}
                  <span
                    className={`w-9 h-9 rounded-xs bg-(--surface) border border-(--border) font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${m.colorClass}`}
                  >
                    {m.short || String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1 block">
                    <span className="block text-sm font-bold uppercase tracking-wide text-(--text)">
                      {m.label}
                    </span>
                    <span className="block text-xs text-(--muted) leading-snug">
                      {SET_TYPE_DESCRIPTIONS[opt]}
                    </span>
                  </span>
                  {isSelected && (
                    <Check size={16} className="text-(--accent) shrink-0" strokeWidth={2.8} />
                  )}
                </span>
              </button>
            )
          })}
        </div>
      </Sheet>
    </>
  )
}

function RpePicker({
  value,
  onChange,
}: {
  value: number | null
  onChange: (rpe: number | null) => void
}) {
  const [open, setOpen] = useState(false)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    activeRef.current?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [open])

  const options: (number | null)[] = [null, ...RPE_VALUES]

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="RPE"
        className={`h-8 w-full bg-(--surface2) border rounded-xs text-center text-xs font-mono tabular-nums cursor-pointer transition-colors ${
          value != null
            ? 'border-(--accent)/60 text-(--accent) font-bold'
            : 'border-(--border) text-(--muted) hover:text-(--text)'
        }`}
      >
        {value ?? '—'}
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setOpen(false)}
                  className="fixed inset-0 bg-black/60 backdrop-blur-xs"
                />
                <motion.div
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 24 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  className="relative z-10 w-full sm:max-w-sm bg-(--border) p-px sm:chamfer-tl shadow-2xl"
                >
                  <div className="bg-(--surface) sm:chamfer-tl p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] border-t-2 border-t-(--accent)">
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-(--accent)">
                        Select RPE // Effort
                      </span>
                      <button
                        type="button"
                        onClick={() => setOpen(false)}
                        className="p-1 text-(--muted) hover:text-(--text) cursor-pointer"
                        aria-label="Close RPE picker"
                      >
                        <X size={14} />
                      </button>
                    </div>

                    <div
                      ref={scrollerRef}
                      className="flex items-center gap-2 overflow-x-auto scroll-smooth no-scrollbar snap-x snap-mandatory py-1"
                    >
                      {options.map((opt) => {
                        const isSelected = value === opt
                        return (
                          <button
                            key={opt ?? 'none'}
                            ref={isSelected ? activeRef : undefined}
                            type="button"
                            onClick={() => {
                              onChange(opt)
                              setOpen(false)
                            }}
                            className={`shrink-0 snap-center min-w-[48px] h-11 p-px chamfer-tl-sm transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-(--accent)'
                                : 'bg-(--border) hover:bg-(--accent)/60'
                            }`}
                          >
                            <span
                              className={`w-full h-full px-3 flex items-center justify-center font-mono text-sm font-bold tabular-nums chamfer-tl-sm transition-colors ${
                                isSelected
                                  ? 'bg-(--accent) text-[#131415]'
                                  : 'bg-(--surface2) text-(--text)'
                              }`}
                            >
                              {opt ?? '—'}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  )
}
