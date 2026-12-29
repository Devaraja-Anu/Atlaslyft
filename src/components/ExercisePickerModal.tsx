import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Search } from 'lucide-react'
import { createCustomExercise, db } from '../db/db'
import {
  EQUIPMENT_LABELS,
  EQUIPMENT_LIST,
  MUSCLE_CATEGORIES,
  MUSCLE_CATEGORY_LABELS,
  MUSCLE_GROUPS,
  MUSCLE_LABELS,
  getMuscleCategory,
} from '../lib/muscles'
import type { Equipment, Exercise, MuscleCategory, MuscleGroup } from '../types'
import { Btn, Input, Sheet } from './ui'

interface Props {
  open: boolean
  onClose: () => void
  onSelect: (exercise: Exercise) => void
  title?: string
}

export default function ExercisePickerModal({
  open,
  onClose,
  onSelect,
  title = 'Add Exercise',
}: Props) {
  const exercisesQuery = useLiveQuery(() => db.exercises.orderBy('name').toArray(), [])
  const exercises = useMemo(() => exercisesQuery ?? [], [exercisesQuery])

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<MuscleCategory | 'all'>('all')
  const [equipment, setEquipment] = useState<Equipment | 'all'>('all')
  const [creating, setCreating] = useState(false)

  const [customName, setCustomName] = useState('')
  const [customMuscle, setCustomMuscle] = useState<MuscleGroup>('chest')
  const [customEquipment, setCustomEquipment] = useState<Equipment>('barbell')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return exercises.filter((ex) => {
      if (q && !ex.name.toLowerCase().includes(q)) return false
      if (category !== 'all' && getMuscleCategory(ex.primaryMuscle) !== category) return false
      if (equipment !== 'all' && ex.equipment !== equipment) return false
      return true
    })
  }, [exercises, query, category, equipment])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customName.trim()) return
    const ex = await createCustomExercise({
      name: customName,
      primaryMuscle: customMuscle,
      equipment: customEquipment,
    })
    setCustomName('')
    setCreating(false)
    onSelect(ex)
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {creating ? (
        <form onSubmit={handleCreate} className="flex flex-col gap-3">
          <div>
            <label className="text-xs font-semibold text-(--muted) uppercase tracking-wider">
              Exercise Name
            </label>
            <Input
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="e.g. Meadow's Row"
              autoFocus
              className="mt-1"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-semibold text-(--muted) uppercase tracking-wider">
                Primary Muscle
              </label>
              <select
                value={customMuscle}
                onChange={(e) => setCustomMuscle(e.target.value as MuscleGroup)}
                className="mt-1 w-full bg-(--surface2) border border-(--border) rounded-xs px-3 py-2 text-sm text-(--text)"
              >
                {MUSCLE_GROUPS.map((m) => (
                  <option key={m} value={m}>
                    {MUSCLE_LABELS[m]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-(--muted) uppercase tracking-wider">
                Equipment
              </label>
              <select
                value={customEquipment}
                onChange={(e) => setCustomEquipment(e.target.value as Equipment)}
                className="mt-1 w-full bg-(--surface2) border border-(--border) rounded-xs px-3 py-2 text-sm text-(--text)"
              >
                {EQUIPMENT_LIST.map((eq) => (
                  <option key={eq} value={eq}>
                    {EQUIPMENT_LABELS[eq]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-2 mt-2">
            <Btn type="button" variant="secondary" className="flex-1" onClick={() => setCreating(false)}>
              Back
            </Btn>
            <Btn type="submit" variant="primary" className="flex-1">
              Create & Add
            </Btn>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-(--muted)" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search exercises (e.g. Bench Press, Row...)"
              className="pl-9"
            />
          </div>

          {/* Broad Muscle Category filter */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <FilterChip active={category === 'all'} onClick={() => setCategory('all')}>
              All Muscles
            </FilterChip>
            {MUSCLE_CATEGORIES.map((cat) => (
              <FilterChip key={cat} active={category === cat} onClick={() => setCategory(cat)}>
                {MUSCLE_CATEGORY_LABELS[cat]}
              </FilterChip>
            ))}
          </div>

          {/* Equipment filter */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <FilterChip active={equipment === 'all'} onClick={() => setEquipment('all')}>
              All Equipment
            </FilterChip>
            {EQUIPMENT_LIST.map((eq) => (
              <FilterChip key={eq} active={equipment === eq} onClick={() => setEquipment(eq)}>
                {EQUIPMENT_LABELS[eq]}
              </FilterChip>
            ))}
          </div>

          <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-(--muted)">
            <span>{filtered.length} exercises</span>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-1 text-(--accent) font-bold cursor-pointer"
            >
              <Plus size={14} /> Custom Exercise
            </button>
          </div>

          <div className="flex flex-col divide-y divide-(--border) max-h-[48dvh] overflow-y-auto -mx-2 px-2">
            {filtered.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => {
                  onSelect(ex)
                  onClose()
                }}
                className="flex items-center justify-between py-2.5 px-2 hover:bg-white/5 text-left cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-(--text)">{ex.name}</p>
                  <p className="text-xs text-(--muted)">
                    {MUSCLE_LABELS[ex.primaryMuscle]} · {EQUIPMENT_LABELS[ex.equipment]}
                  </p>
                </div>
                <Plus size={16} className="text-(--accent) shrink-0" />
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="text-sm text-(--muted) text-center py-8">
                No matching exercises. Try creating a custom one!
              </p>
            )}
          </div>
        </div>
      )}
    </Sheet>
  )
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 px-2.5 py-1 rounded-xs font-mono text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
        active
          ? 'bg-(--accent) text-[#131415]'
          : 'bg-(--surface2) border border-(--border) text-(--muted) hover:text-(--text)'
      }`}
    >
      {children}
    </button>
  )
}
