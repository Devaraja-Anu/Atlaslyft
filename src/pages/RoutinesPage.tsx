import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { LayoutTemplate, Play, Plus, Trash2 } from 'lucide-react'
import { db, getActiveWorkout, getSettings, startWorkoutFromRoutine } from '../db/db'
import { useToast } from '../hooks/useToast'
import ExercisePickerModal from '../components/ExercisePickerModal'
import { Btn, Card, EmptyState, Input, SectionLabel, Sheet } from '../components/ui'
import type { Exercise, RoutineExercise } from '../types'

interface DraftExercise {
  exercise: Exercise
  targetSets: number
  targetReps: string
  restSeconds: number
}

export default function RoutinesPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const routines = useLiveQuery(() => db.routines.orderBy('updatedAt').reverse().toArray(), []) ?? []
  const exercises = useLiveQuery(() => db.exercises.toArray(), []) ?? []
  const activeWorkout = useLiveQuery(() => getActiveWorkout(), [])
  const exMap = new Map(exercises.map((e) => [e.id!, e]))

  const [createOpen, setCreateOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [drafts, setDrafts] = useState<DraftExercise[]>([])

  const handleStart = async (routineId: number) => {
    if (activeWorkout) {
      toast('Finish or discard your active workout first')
      navigate('/')
      return
    }
    await startWorkoutFromRoutine(routineId)
    navigate('/')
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
    <div className="min-h-dvh pb-28">
      <div className="sticky top-0 z-20 bg-[--bg]/90 backdrop-blur-xl border-b border-[--border] px-4 pt-4 pb-3 flex items-center justify-between">
        <h1
          className="text-4xl font-black uppercase tracking-widest leading-none"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Routines
        </h1>
        <Btn variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
          <Plus size={15} /> New Routine
        </Btn>
      </div>

      <div className="px-4 pt-2 max-w-2xl mx-auto">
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
              <Card key={r.id} className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-base text-[--text]">{r.name}</p>
                    <p className="text-xs text-[--muted]">{r.description}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Btn variant="primary" size="sm" onClick={() => void handleStart(r.id!)}>
                      <Play size={13} fill="currentColor" /> Start
                    </Btn>
                    <Btn
                      variant="ghost"
                      size="icon"
                      onClick={() => void db.routines.delete(r.id!)}
                      title="Delete routine"
                    >
                      <Trash2 size={15} />
                    </Btn>
                  </div>
                </div>
                <p className="text-xs text-[--muted]">
                  {r.exercises.map((re) => exMap.get(re.exerciseId)?.name ?? 'Exercise').join(' · ')}
                </p>
              </Card>
            ))}
          </div>
        )}

        <SectionLabel>Starter Programs</SectionLabel>
        <div className="flex flex-col gap-2.5">
          {presetRoutines.map((r) => (
            <Card key={r.id} className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-base text-[--text]">{r.name}</p>
                  <p className="text-xs text-[--muted]">{r.description}</p>
                </div>
                <Btn variant="primary" size="sm" onClick={() => void handleStart(r.id!)}>
                  <Play size={13} fill="currentColor" /> Start
                </Btn>
              </div>
              <p className="text-xs text-[--muted]">
                {r.exercises
                  .map((re) => `${exMap.get(re.exerciseId)?.name ?? 'Exercise'} (${re.targetSets}×${re.targetReps})`)
                  .join(' · ')}
              </p>
            </Card>
          ))}
        </div>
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
            <span className="text-xs font-bold uppercase tracking-wider text-[--muted]">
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
                className="flex items-center justify-between gap-2 bg-[--surface2] rounded-xl px-3 py-2"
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
                  className="w-12 bg-[--surface] border border-[--border] rounded-lg text-center text-xs py-1"
                  aria-label="Target sets"
                />
                <span className="text-xs text-[--muted]">sets</span>
                <button
                  type="button"
                  onClick={() => setDrafts((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-[--muted] hover:text-rose-400 p-1 cursor-pointer"
                >
                  <Trash2 size={14} />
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
