import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, ChevronUp, Dumbbell, LayoutTemplate, Play, Plus, X, Zap } from 'lucide-react'
import {
  db,
  getActiveWorkout,
  getSettings,
  startEmptyWorkout,
  startWorkoutFromRoutine,
} from '../db/db'
import { useToast } from '../hooks/useToast'
import { useWorkoutUI } from '../hooks/useWorkoutUI'
import ActiveWorkout from '../components/ActiveWorkout'
import ExercisePickerModal from '../components/ExercisePickerModal'
import {
  Btn,
  Card,
  CrosshairDivider,
  EmptyState,
  Input,
  SectionLabel,
  Sheet,
  TelemetryHeader,
} from '../components/ui'
import type { Exercise, Routine, RoutineExercise } from '../types'

interface DraftExercise {
  exercise: Exercise
  targetSets: number
  targetReps: string
  restSeconds: number
}

export default function WorkoutPage() {
  const toast = useToast()
  const { minimized, setMinimized } = useWorkoutUI()

  const activeWorkout = useLiveQuery(() => getActiveWorkout(), [])
  const routines =
    useLiveQuery(() => db.routines.orderBy('updatedAt').reverse().toArray(), []) ?? []
  const exercises = useLiveQuery(() => db.exercises.toArray(), []) ?? []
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

  const exMap = new Map(exercises.map((e) => [e.id!, e]))

  const [createOpen, setCreateOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [drafts, setDrafts] = useState<DraftExercise[]>([])

  if (activeWorkout && !minimized) {
    return <ActiveWorkout workout={activeWorkout} />
  }

  const handleStartEmpty = async () => {
    if (activeWorkout) {
      toast('Finish or discard your active workout first')
      return
    }
    setMinimized(false)
    await startEmptyWorkout()
  }

  const handleStartRoutine = async (routineId: number) => {
    if (activeWorkout) {
      toast('Finish or discard your active workout first')
      return
    }
    setMinimized(false)
    await startWorkoutFromRoutine(routineId)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || drafts.length === 0) return
    const now = Date.now()
    const routineExercises: RoutineExercise[] = drafts.map((d, idx) => ({
      exerciseId: d.exercise.id!,
      order: idx,
      targetSets: d.targetSets,
      targetReps: d.targetReps,
      restSeconds: d.restSeconds,
    }))
    await db.routines.add({
      name: name.trim(),
      description: desc.trim() || 'Custom routine',
      isPreset: false,
      exercises: routineExercises,
      createdAt: now,
      updatedAt: now,
    })
    setName('')
    setDesc('')
    setDrafts([])
    setCreateOpen(false)
    toast('Routine saved')
  }

  const addDraftExercise = async (ex: Exercise) => {
    const settings = await getSettings()
    setDrafts((prev) => [
      ...prev,
      { exercise: ex, targetSets: 3, targetReps: '8-10', restSeconds: settings.defaultRestSeconds },
    ])
  }

  const presetRoutines = routines.filter((r) => r.isPreset)
  const customRoutines = routines.filter((r) => !r.isPreset)

  return (
    <div className={`min-h-dvh ${activeWorkout ? 'pb-36' : 'pb-24'}`}>
      <TelemetryHeader
        eyebrow="ATLASLYFT / TRAINING SYSTEM"
        rightTag={activeWorkout ? 'SYS // BACKGROUND' : 'SYS // READY'}
        title="Workout"
        subtitle={`${routines.length} PROGRAMS LOADED`}
        rightSlot={
          <Btn variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus size={14} /> New Routine
          </Btn>
        }
      />

      <div className="px-4 pt-4 max-w-2xl mx-auto">
        {/* 1-Click Start Empty Workout */}
        <Btn
          variant="primary"
          size="lg"
          className="w-full py-4 text-sm font-mono"
          onClick={() => void handleStartEmpty()}
        >
          <Zap size={16} fill="currentColor" /> Start Empty Workout
        </Btn>

        <CrosshairDivider className="mt-5" />

        {/* My Routines */}
        <SectionLabel>My Routines</SectionLabel>
        {customRoutines.length === 0 ? (
          <EmptyState
            icon={<LayoutTemplate size={28} />}
            title="No custom routines yet"
            subtitle="Build your own split or start from a preset below."
            action={
              <Btn variant="secondary" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus size={14} /> Create Routine
              </Btn>
            }
          />
        ) : (
          <div className="flex flex-col gap-2.5">
            {customRoutines.map((r) => (
              <RoutineCard
                key={r.id}
                routine={r}
                exMap={exMap}
                onStart={() => void handleStartRoutine(r.id!)}
                onDelete={() => void db.routines.delete(r.id!)}
              />
            ))}
          </div>
        )}

        <CrosshairDivider className="mt-5" />

        {/* Starter Programs */}
        <SectionLabel>Starter Programs</SectionLabel>
        <div className="flex flex-col gap-2.5">
          {presetRoutines.map((r) => (
            <RoutineCard
              key={r.id}
              routine={r}
              exMap={exMap}
              onStart={() => void handleStartRoutine(r.id!)}
            />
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

      <Sheet open={createOpen} onClose={() => setCreateOpen(false)} title="Create Routine">
        <form onSubmit={handleCreate} className="flex flex-col gap-3">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Routine name (e.g. Upper A)"
            required
          />
          <Input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Short description (optional)"
          />

          <div className="flex items-center justify-between mt-1">
            <span className="text-xs font-bold uppercase tracking-wider text-(--muted)">
              Exercises ({drafts.length})
            </span>
            <Btn type="button" variant="secondary" size="sm" onClick={() => setPickerOpen(true)}>
              <Plus size={14} /> Add Exercise
            </Btn>
          </div>

          <div className="flex flex-col gap-2 max-h-56 overflow-y-auto">
            {drafts.map((d, idx) => (
              <div
                key={`${d.exercise.id}-${idx}`}
                className="flex items-center justify-between gap-2 bg-(--surface2) border border-(--border) rounded-xs px-3 py-2"
              >
                <span className="text-sm font-medium truncate flex-1">{d.exercise.name}</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={d.targetSets}
                  onChange={(e) => {
                    const val = Math.max(1, parseInt(e.target.value, 10) || 1)
                    setDrafts((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, targetSets: val } : item)),
                    )
                  }}
                  className="w-12 bg-(--surface) border border-(--border) rounded-xs text-center font-mono text-xs py-1"
                  aria-label="Target sets"
                />
                <span className="font-mono text-[11px] uppercase text-(--muted)">sets</span>
                <button
                  type="button"
                  onClick={() => setDrafts((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-(--muted) hover:text-rose-400 p-1 cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>

          <Btn type="submit" variant="primary" disabled={!name.trim() || drafts.length === 0}>
            Save Routine
          </Btn>
        </form>
      </Sheet>

      <ExercisePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(ex) => void addDraftExercise(ex)}
      />
    </div>
  )
}

function RoutineCard({
  routine,
  exMap,
  onStart,
  onDelete,
}: {
  routine: Routine
  exMap: Map<number, Exercise>
  onStart: () => void
  onDelete?: () => void
}) {
  const [open, setOpen] = useState(false)
  const sorted = [...routine.exercises].sort((a, b) => a.order - b.order)

  return (
    <Card className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex-1 min-w-0 text-left cursor-pointer group"
          aria-expanded={open}
        >
          <div className="flex items-center gap-1.5">
            <p className="font-bold text-base uppercase tracking-wide text-(--text) truncate">
              {routine.name}
            </p>
            {open ? (
              <ChevronUp size={15} className="text-(--accent) shrink-0" />
            ) : (
              <ChevronDown size={15} className="text-(--muted) group-hover:text-(--text) shrink-0" />
            )}
          </div>
          <p className="font-mono text-[11px] text-(--muted) truncate">
            {sorted.length} EXERCISES · {routine.description}
          </p>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <Btn variant="primary" size="sm" onClick={onStart}>
            <Play size={13} fill="currentColor" /> Start
          </Btn>
          {onDelete && (
            <Btn variant="ghost" size="icon" onClick={onDelete} title="Delete routine">
              <X size={15} />
            </Btn>
          )}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <ul className="mt-1 pt-2.5 border-t border-(--border) flex flex-col gap-1.5">
              {sorted.map((re, idx) => (
                <li
                  key={`${re.exerciseId}-${idx}`}
                  className="flex items-center justify-between gap-2 px-2 py-1.5 bg-(--surface2)/60 border-l-2 border-l-(--accent)"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[10px] font-bold text-(--accent) tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-xs font-semibold text-(--text) truncate">
                      {exMap.get(re.exerciseId)?.name ?? 'Exercise'}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-(--muted) tabular-nums shrink-0">
                    {re.targetSets}×{re.targetReps} · {re.restSeconds}s
                  </span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  )
}
