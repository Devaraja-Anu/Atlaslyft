import { db, exportAllData, getLocalDateString } from '../db/db'
import type { AppSettings, Exercise, Routine, Workout, WorkoutExercise, WorkoutSet } from '../types'

export interface BackupPayload {
  version?: number
  exportedAt?: string
  exercises?: Exercise[]
  workouts?: Workout[]
  workoutExercises?: WorkoutExercise[]
  sets?: WorkoutSet[]
  routines?: Routine[]
  settings?: AppSettings[]
}

export async function exportJSON(): Promise<void> {
  const data = await exportAllData()
  download(
    JSON.stringify(data, null, 2),
    `atlaslyft-backup-${getLocalDateString()}.json`,
    'application/json',
  )
}

export async function exportCSV(): Promise<void> {
  const data = await exportAllData()
  const exMap = new Map(data.exercises.map((e) => [e.id!, e]))
  const wMap = new Map(data.workouts.map((w) => [w.id!, w]))
  const weMap = new Map(data.workoutExercises.map((we) => [we.id!, we]))
  const unit = data.settings.find((s) => s.key === 'preferences')?.unit ?? 'kg'

  const rows: (string | number)[][] = [
    ['Date', 'Workout', 'Exercise', 'Muscle', 'Equipment', 'Set #', 'Type', 'Weight', 'Unit', 'Reps', 'RPE', 'Completed'],
  ]

  for (const s of data.sets) {
    const we = weMap.get(s.workoutExerciseId)
    if (!we) continue
    const w = wMap.get(we.workoutId)
    const ex = exMap.get(we.exerciseId)
    if (!w || !ex) continue
    const date = getLocalDateString(new Date(w.startedAt))
    rows.push([
      date,
      w.name,
      ex.name,
      ex.primaryMuscle,
      ex.equipment,
      s.order + 1,
      s.type,
      s.weight ?? '',
      unit,
      s.reps ?? '',
      s.rpe ?? '',
      s.completed ? 'yes' : 'no',
    ])
  }

  const csv = rows
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    .join('\n')
  download(csv, `atlaslyft-export-${getLocalDateString()}.csv`, 'text/csv')
}

export async function importJSONText(jsonText: string): Promise<{ workouts: number; sets: number }> {
  const parsed = JSON.parse(jsonText) as BackupPayload
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.exercises) || !Array.isArray(parsed.workouts)) {
    throw new Error('Invalid Atlaslyft backup JSON')
  }

  const exercises = parsed.exercises
  const workouts = parsed.workouts
  const workoutExercises = Array.isArray(parsed.workoutExercises) ? parsed.workoutExercises : []
  const sets = Array.isArray(parsed.sets) ? parsed.sets : []
  const routines = Array.isArray(parsed.routines) ? parsed.routines : []
  const settings = Array.isArray(parsed.settings) ? parsed.settings : []

  await db.transaction(
    'rw',
    [db.exercises, db.workouts, db.workoutExercises, db.sets, db.routines, db.settings],
    async () => {
      await Promise.all([
        db.exercises.clear(),
        db.workouts.clear(),
        db.workoutExercises.clear(),
        db.sets.clear(),
        db.routines.clear(),
        db.settings.clear(),
      ])
      if (exercises.length) await db.exercises.bulkPut(exercises)
      if (workouts.length) await db.workouts.bulkPut(workouts)
      if (workoutExercises.length) await db.workoutExercises.bulkPut(workoutExercises)
      if (sets.length) await db.sets.bulkPut(sets)
      if (routines.length) await db.routines.bulkPut(routines)
      if (settings.length) await db.settings.bulkPut(settings)
    },
  )

  return { workouts: workouts.length, sets: sets.length }
}

export async function importJSON(file: File): Promise<{ workouts: number; sets: number }> {
  return importJSONText(await file.text())
}

function download(content: string, filename: string, type: string): void {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type }))
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}
