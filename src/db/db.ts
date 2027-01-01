import Dexie, { type Table } from 'dexie'
import { format, startOfWeek, subWeeks } from 'date-fns'
import { MUSCLE_CATEGORIES, MUSCLE_CATEGORY_LABELS, MUSCLE_TO_CATEGORY } from '../lib/muscles'
import type {
  AppSettings,
  Equipment,
  Exercise,
  ExercisePRBaseline,
  HydratedWorkout,
  HydratedWorkoutExercise,
  MuscleCategory,
  MuscleGroup,
  PRData,
  Routine,
  RoutineExercise,
  SetType,
  WeightUnit,
  Workout,
  WorkoutExercise,
  WorkoutRating,
  WorkoutSet,
  WorkoutSummaryData,
  WorkoutSummaryMuscle,
  WorkoutSummaryPR,
  WorkoutSummaryTopSet,
} from '../types'
import { SEED_EXERCISES, SEED_ROUTINES } from './seed'

class AtlaslyftDB extends Dexie {
  exercises!: Table<Exercise, number>
  workouts!: Table<Workout, number>
  workoutExercises!: Table<WorkoutExercise, number>
  sets!: Table<WorkoutSet, number>
  routines!: Table<Routine, number>
  settings!: Table<AppSettings, string>

  constructor() {
    super('AtlaslyftDB')
    // Future schema changes must add a new this.version(N).stores(...).upgrade(...)
    // block rather than modifying version(1) so existing mobile installs migrate safely.
    this.version(1).stores({
      exercises: '++id, name, primaryMuscle, equipment, isCustom',
      workouts: '++id, status, routineId, startedAt, finishedAt',
      workoutExercises: '++id, workoutId, exerciseId, order',
      sets: '++id, workoutExerciseId, order, completed',
      routines: '++id, name, isPreset, updatedAt',
      settings: 'key',
    })
  }
}

export const db = new AtlaslyftDB()

export const DEFAULT_SETTINGS: AppSettings = {
  key: 'preferences',
  unit: 'kg',
  defaultRestSeconds: 90,
}

let seedPromise: Promise<void> | null = null

/**
 * Idempotently seeds starter exercises, preset routines, and default settings.
 */
export async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise
  seedPromise = (async () => {
    const existingSettings = await db.settings.get('preferences')
    if (!existingSettings) {
      await db.settings.put(DEFAULT_SETTINGS)
    }

    const exerciseCount = await db.exercises.count()
    const now = Date.now()
    if (exerciseCount === 0) {
      await db.exercises.bulkAdd(
        SEED_EXERCISES.map((ex) => ({
          ...ex,
          isCustom: false,
          createdAt: now,
        })),
      )
    }

    const routineCount = await db.routines.count()
    if (routineCount === 0) {
      const allExercises = await db.exercises.toArray()
      const byName = new Map(allExercises.map((e) => [e.name.toLowerCase(), e.id!]))
      const routinesToAdd: Omit<Routine, 'id'>[] = []

      for (const r of SEED_ROUTINES) {
        const exercises: RoutineExercise[] = []
        r.exercises.forEach((item, idx) => {
          const exerciseId = byName.get(item.name.toLowerCase())
          if (exerciseId != null) {
            exercises.push({
              exerciseId,
              order: idx,
              targetSets: item.targetSets,
              targetReps: item.targetReps,
              restSeconds: item.restSeconds,
            })
          }
        })
        if (exercises.length > 0) {
          routinesToAdd.push({
            name: r.name,
            description: r.description,
            isPreset: true,
            exercises,
            createdAt: now,
            updatedAt: now,
          })
        }
      }

      if (routinesToAdd.length > 0) {
        await db.routines.bulkAdd(routinesToAdd)
      }
    }
  })()

  try {
    await seedPromise
  } finally {
    seedPromise = null
  }
}

export async function getSettings(): Promise<AppSettings> {
  const s = await db.settings.get('preferences')
  return s ?? DEFAULT_SETTINGS
}

export async function updateSettings(patch: Partial<Omit<AppSettings, 'key'>>): Promise<AppSettings> {
  const current = await getSettings()
  const next: AppSettings = { ...current, ...patch, key: 'preferences' }
  await db.settings.put(next)
  return next
}

export function deletedExerciseFallback(id: number): Exercise {
  return {
    id,
    name: 'Deleted Exercise',
    primaryMuscle: 'other',
    equipment: 'other',
    isCustom: true,
    createdAt: 0,
  }
}

export async function createCustomExercise(input: {
  name: string
  primaryMuscle: MuscleGroup
  equipment: Equipment
}): Promise<Exercise> {
  const trimmed = input.name.trim()
  const existing = await db.exercises.where('name').equalsIgnoreCase(trimmed).first()
  if (existing) return existing
  const id = await db.exercises.add({
    name: trimmed,
    primaryMuscle: input.primaryMuscle,
    equipment: input.equipment,
    isCustom: true,
    createdAt: Date.now(),
  })
  return (await db.exercises.get(id))!
}

// ── Workout Lifecycle ─────────────────────────────────────────────────────────

export async function getActiveWorkout(): Promise<Workout | undefined> {
  return db.workouts.where('status').equals('active').first()
}

export async function startEmptyWorkout(name = 'Workout'): Promise<Workout> {
  const existing = await getActiveWorkout()
  if (existing) return existing
  const id = await db.workouts.add({
    name,
    status: 'active',
    routineId: null,
    startedAt: Date.now(),
    finishedAt: null,
  })
  return (await db.workouts.get(id))!
}

export async function startWorkoutFromRoutine(routineId: number): Promise<Workout> {
  const existing = await getActiveWorkout()
  if (existing) return existing

  const routine = await db.routines.get(routineId)
  if (!routine) throw new Error('Routine not found')

  const workoutId = await db.transaction(
    'rw',
    [db.workouts, db.workoutExercises, db.sets],
    async () => {
      const wId = await db.workouts.add({
        name: routine.name,
        status: 'active',
        routineId: routine.id!,
        startedAt: Date.now(),
        finishedAt: null,
      })

      const sorted = [...routine.exercises].sort((a, b) => a.order - b.order)
      for (let i = 0; i < sorted.length; i++) {
        const re = sorted[i]
        const weId = await db.workoutExercises.add({
          workoutId: wId,
          exerciseId: re.exerciseId,
          order: i,
          restSeconds: re.restSeconds,
          notes: '',
        })
        const setCount = Math.max(1, re.targetSets)
        const setsToCreate: Omit<WorkoutSet, 'id'>[] = []
        for (let s = 0; s < setCount; s++) {
          setsToCreate.push({
            workoutExerciseId: weId,
            order: s,
            type: 'normal',
            weight: null,
            reps: null,
            rpe: null,
            completed: false,
            completedAt: null,
          })
        }
        await db.sets.bulkAdd(setsToCreate)
      }

      return wId
    },
  )

  return (await db.workouts.get(workoutId))!
}

export async function finishWorkout(workoutId: number): Promise<number> {
  const finishedAt = Date.now()
  await db.workouts.update(workoutId, {
    status: 'completed',
    finishedAt,
  })
  return finishedAt
}

export async function getCompletedWorkoutCount(): Promise<number> {
  return db.workouts.where('status').equals('completed').count()
}

export async function updateWorkoutRating(
  workoutId: number,
  rating: WorkoutRating | null,
): Promise<void> {
  await db.workouts.update(workoutId, { rating })
}

export async function getPostWorkoutContext(workout: Workout): Promise<{
  totalWorkoutsCompleted: number
  weeklyStreak: number
  workoutsThisWeek: number
  previousSessionVolume: number | null
}> {
  const completed = await db.workouts.where('status').equals('completed').toArray()
  const totalWorkoutsCompleted = completed.length
  const now = Date.now()
  const weeklyStreak = calcWeeklyStreak(completed, now)
  const weekStartMs = startOfWeek(now, { weekStartsOn: 1 }).getTime()
  const workoutsThisWeek = completed.filter((w) => w.startedAt >= weekStartMs).length

  const normalizedName = workout.name.trim().toLowerCase()
  const prior = completed
    .filter((w) => {
      if (w.id === workout.id || w.startedAt >= workout.startedAt) return false
      if (workout.routineId != null) return w.routineId === workout.routineId
      return w.name.trim().toLowerCase() === normalizedName
    })
    .sort((a, b) => b.startedAt - a.startedAt)[0]

  let previousSessionVolume: number | null = null
  if (prior?.id != null) {
    const wes = await db.workoutExercises.where('workoutId').equals(prior.id).toArray()
    const weIds = wes.map((we) => we.id!).filter(Boolean)
    if (weIds.length > 0) {
      const sets = await db.sets.where('workoutExerciseId').anyOf(weIds).toArray()
      previousSessionVolume = sets.reduce((sum, s) => sum + calcSetVolume(s), 0)
    } else {
      previousSessionVolume = 0
    }
  }

  return {
    totalWorkoutsCompleted,
    weeklyStreak,
    workoutsThisWeek,
    previousSessionVolume,
  }
}

export async function discardWorkout(workoutId: number): Promise<void> {
  await db.transaction('rw', [db.workouts, db.workoutExercises, db.sets], async () => {
    const wes = await db.workoutExercises.where('workoutId').equals(workoutId).toArray()
    const weIds = wes.map((we) => we.id!).filter(Boolean)
    if (weIds.length > 0) {
      await db.sets.where('workoutExerciseId').anyOf(weIds).delete()
    }
    await db.workoutExercises.where('workoutId').equals(workoutId).delete()
    await db.workouts.delete(workoutId)
  })
}

// ── Workout Exercises & Sets ──────────────────────────────────────────────────

export async function addExerciseToWorkout(
  workoutId: number,
  exerciseId: number,
  initialSets = 1,
): Promise<WorkoutExercise> {
  const settings = await getSettings()
  const count = await db.workoutExercises.where('workoutId').equals(workoutId).count()
  const weId = await db.workoutExercises.add({
    workoutId,
    exerciseId,
    order: count,
    restSeconds: settings.defaultRestSeconds,
    notes: '',
  })
  const setsToCreate: Omit<WorkoutSet, 'id'>[] = []
  for (let i = 0; i < initialSets; i++) {
    setsToCreate.push({
      workoutExerciseId: weId,
      order: i,
      type: 'normal',
      weight: null,
      reps: null,
      rpe: null,
      completed: false,
      completedAt: null,
    })
  }
  if (setsToCreate.length > 0) {
    await db.sets.bulkAdd(setsToCreate)
  }
  return (await db.workoutExercises.get(weId))!
}

export async function removeWorkoutExercise(workoutExerciseId: number): Promise<void> {
  const target = await db.workoutExercises.get(workoutExerciseId)
  if (!target) return
  await db.transaction('rw', [db.workoutExercises, db.sets], async () => {
    await db.sets.where('workoutExerciseId').equals(workoutExerciseId).delete()
    await db.workoutExercises.delete(workoutExerciseId)
    const remaining = await db.workoutExercises
      .where('workoutId')
      .equals(target.workoutId)
      .sortBy('order')
    await Promise.all(
      remaining.map((we, idx) =>
        we.order !== idx ? db.workoutExercises.update(we.id!, { order: idx }) : Promise.resolve(0),
      ),
    )
  })
}

export async function reorderWorkoutExercises(orderedIds: number[]): Promise<void> {
  await db.transaction('rw', db.workoutExercises, async () => {
    await Promise.all(
      orderedIds.map((id, idx) => db.workoutExercises.update(id, { order: idx })),
    )
  })
}

export async function updateWorkoutExercise(
  workoutExerciseId: number,
  patch: Partial<Pick<WorkoutExercise, 'notes' | 'restSeconds'>>,
): Promise<void> {
  const sanitized = { ...patch }
  if (typeof sanitized.notes === 'string') {
    sanitized.notes = sanitized.notes.slice(0, 160)
  }
  await db.workoutExercises.update(workoutExerciseId, sanitized)
}

export async function addSetToExercise(
  workoutExerciseId: number,
  type: SetType = 'normal',
): Promise<number> {
  const existing = await db.sets
    .where('workoutExerciseId')
    .equals(workoutExerciseId)
    .sortBy('order')
  const last = existing[existing.length - 1]
  return db.sets.add({
    workoutExerciseId,
    order: existing.length,
    type,
    weight: last?.weight ?? null,
    reps: last?.reps ?? null,
    rpe: null,
    completed: false,
    completedAt: null,
  })
}

export async function updateSet(
  setId: number,
  patch: Partial<Omit<WorkoutSet, 'id' | 'workoutExerciseId'>>,
): Promise<void> {
  const next = { ...patch }
  if (next.completed === true && next.completedAt === undefined) {
    next.completedAt = Date.now()
  } else if (next.completed === false) {
    next.completedAt = null
  }
  await db.sets.update(setId, next)
}

export async function deleteSetAndReorder(setId: number): Promise<void> {
  const target = await db.sets.get(setId)
  if (!target) return
  await db.transaction('rw', db.sets, async () => {
    await db.sets.delete(setId)
    const remaining = await db.sets
      .where('workoutExerciseId')
      .equals(target.workoutExerciseId)
      .sortBy('order')
    await Promise.all(
      remaining.map((s, idx) =>
        s.order !== idx ? db.sets.update(s.id!, { order: idx }) : Promise.resolve(0),
      ),
    )
  })
}

// ── Previous Performance & Hydration ──────────────────────────────────────────

export async function getPreviousExerciseSets(
  exerciseId: number,
  beforeStartedAt: number,
): Promise<WorkoutSet[]> {
  const completedWorkouts = await db.workouts
    .where('status')
    .equals('completed')
    .and((w) => w.startedAt < beforeStartedAt)
    .toArray()

  if (completedWorkouts.length === 0) return []
  completedWorkouts.sort((a, b) => b.startedAt - a.startedAt)

  const wes = await db.workoutExercises.where('exerciseId').equals(exerciseId).toArray()
  const weByWorkout = new Map(wes.map((we) => [we.workoutId, we]))

  for (const w of completedWorkouts) {
    const we = weByWorkout.get(w.id!)
    if (!we) continue
    const sets = await db.sets.where('workoutExerciseId').equals(we.id!).sortBy('order')
    const completedSets = sets.filter((s) => s.completed)
    if (completedSets.length > 0) return sets
  }

  return []
}

export async function hydrateWorkout(workout: Workout): Promise<HydratedWorkout> {
  const wes = await db.workoutExercises
    .where('workoutId')
    .equals(workout.id!)
    .sortBy('order')
  if (wes.length === 0) return { ...workout, exercises: [] }

  const exIds = [...new Set(wes.map((we) => we.exerciseId))]
  const weIds = wes.map((we) => we.id!).filter(Boolean)

  const [exList, allSets, prevLists, prBaselines] = await Promise.all([
    db.exercises.bulkGet(exIds),
    db.sets.where('workoutExerciseId').anyOf(weIds).toArray(),
    Promise.all(wes.map((we) => getPreviousExerciseSets(we.exerciseId, workout.startedAt))),
    getExercisePRBaselines(exIds, workout.startedAt),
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

  const exercises: HydratedWorkoutExercise[] = wes.map((we, idx) => ({
    ...we,
    exercise: exMap.get(we.exerciseId) ?? deletedExerciseFallback(we.exerciseId),
    sets: (setsByWe.get(we.id!) ?? []).sort((a, b) => a.order - b.order),
    previousSets: prevLists[idx] ?? [],
    previousPR: prBaselines.get(we.exerciseId),
  }))

  return { ...workout, exercises }
}

// ── Analytics & Calculations ──────────────────────────────────────────────────

export function calcE1RM(weight: number, reps: number): number {
  if (reps <= 0 || weight <= 0) return 0
  if (reps === 1) return weight
  return Math.round(weight * (1 + reps / 30) * 10) / 10
}

export function calcSetVolume(set: Pick<WorkoutSet, 'weight' | 'reps' | 'completed'>): number {
  if (!set.completed) return 0
  return (set.weight ?? 0) * (set.reps ?? 0)
}

export function calcWorkoutCompletion(exercises: HydratedWorkoutExercise[]): {
  completedSets: number
  totalSets: number
  percent: number
} {
  let completedSets = 0
  let totalSets = 0
  for (const ex of exercises) {
    for (const s of ex.sets) {
      totalSets++
      if (s.completed) completedSets++
    }
  }
  const percent = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0
  return { completedSets, totalSets, percent }
}

export function calcAverageWorkingRPE(sets: WorkoutSet[]): number | null {
  const working = sets.filter(
    (s) => s.completed && s.type !== 'warmup' && s.rpe != null && s.rpe > 0,
  )
  if (working.length === 0) return null
  const sum = working.reduce((acc, s) => acc + (s.rpe ?? 0), 0)
  return Math.round((sum / working.length) * 10) / 10
}

export async function getExerciseHistory(
  exerciseId: number,
  limit = 30,
): Promise<Array<{ workout: Workout; sets: WorkoutSet[] }>> {
  const wes = await db.workoutExercises.where('exerciseId').equals(exerciseId).toArray()
  if (wes.length === 0) return []

  const wIds = [...new Set(wes.map((we) => we.workoutId))]
  const weIds = wes.map((we) => we.id!).filter(Boolean)

  const [workouts, allSets] = await Promise.all([
    db.workouts.bulkGet(wIds),
    db.sets.where('workoutExerciseId').anyOf(weIds).toArray(),
  ])

  const wMap = new Map<number, Workout>()
  for (const w of workouts) {
    if (w?.id != null && w.status === 'completed') wMap.set(w.id, w)
  }

  const setsByWe = new Map<number, WorkoutSet[]>()
  for (const s of allSets) {
    if (!s.completed) continue
    const arr = setsByWe.get(s.workoutExerciseId)
    if (arr) arr.push(s)
    else setsByWe.set(s.workoutExerciseId, [s])
  }

  const result: Array<{ workout: Workout; sets: WorkoutSet[] }> = []
  for (const we of wes) {
    const workout = wMap.get(we.workoutId)
    const sets = (setsByWe.get(we.id!) ?? []).sort((a, b) => a.order - b.order)
    if (workout && sets.length > 0) result.push({ workout, sets })
  }

  result.sort((a, b) => b.workout.startedAt - a.workout.startedAt)
  return result.slice(0, limit)
}

export async function getPR(exerciseId: number): Promise<PRData> {
  const history = await getExerciseHistory(exerciseId, 100)
  let bestWeight = 0
  let bestVolume = 0
  let bestE1RM = 0

  for (const { sets } of history) {
    for (const s of sets) {
      if (s.type === 'warmup') continue
      const w = s.weight ?? 0
      const r = s.reps ?? 0
      if (w > bestWeight) bestWeight = w
      const vol = w * r
      if (vol > bestVolume) bestVolume = vol
      const e1rm = calcE1RM(w, r)
      if (e1rm > bestE1RM) bestE1RM = e1rm
    }
  }
  return { bestWeight, bestVolume, bestE1RM }
}

function getSetPRMetric(set: WorkoutSet): { kind: 'e1rm' | 'reps'; value: number } | null {
  if (!set.completed || set.type === 'warmup') return null
  const w = set.weight ?? 0
  const r = set.reps ?? 0
  if (r <= 0) return null
  if (w > 0) return { kind: 'e1rm', value: calcE1RM(w, r) }
  return { kind: 'reps', value: r }
}

export function updatePRBaseline(
  baseline: ExercisePRBaseline,
  sets: WorkoutSet[],
): ExercisePRBaseline {
  let { hasHistory, bestE1RM, bestRepsAtZeroWeight } = baseline
  for (const s of sets) {
    const metric = getSetPRMetric(s)
    if (!metric) continue
    hasHistory = true
    if (metric.kind === 'e1rm') {
      if (metric.value > bestE1RM) bestE1RM = metric.value
    } else if (metric.value > bestRepsAtZeroWeight) {
      bestRepsAtZeroWeight = metric.value
    }
  }
  return { hasHistory, bestE1RM, bestRepsAtZeroWeight }
}

export function doesSetBeatPR(set: WorkoutSet, baseline?: ExercisePRBaseline): boolean {
  if (!baseline?.hasHistory) return false
  const metric = getSetPRMetric(set)
  if (!metric) return false
  if (metric.kind === 'e1rm') {
    return metric.value > baseline.bestE1RM
  }
  return baseline.bestE1RM === 0 && metric.value > baseline.bestRepsAtZeroWeight
}

export function findWorkoutExercisePRSetId(
  sets: WorkoutSet[],
  baseline?: ExercisePRBaseline,
): number | null {
  if (!baseline?.hasHistory) return null
  let bestSetId: number | null = null
  let bestKind: 'e1rm' | 'reps' | null = null
  let bestVal = 0

  for (const s of sets) {
    if (s.id == null || !doesSetBeatPR(s, baseline)) continue
    const metric = getSetPRMetric(s)!
    if (metric.kind === 'e1rm') {
      if (bestKind !== 'e1rm' || metric.value > bestVal) {
        bestKind = 'e1rm'
        bestVal = metric.value
        bestSetId = s.id
      }
    } else if (bestKind === null && metric.value > bestVal) {
      bestKind = 'reps'
      bestVal = metric.value
      bestSetId = s.id
    }
  }
  return bestSetId
}

export async function getExercisePRBaselines(
  exerciseIds: number[],
  beforeStartedAt: number,
): Promise<Map<number, ExercisePRBaseline>> {
  const result = new Map<number, ExercisePRBaseline>()
  if (exerciseIds.length === 0) return result

  const priorWorkouts = await db.workouts
    .where('status')
    .equals('completed')
    .and((w) => w.startedAt < beforeStartedAt)
    .toArray()

  if (priorWorkouts.length === 0) {
    for (const id of exerciseIds) {
      result.set(id, { hasHistory: false, bestE1RM: 0, bestRepsAtZeroWeight: 0 })
    }
    return result
  }

  const validWIds = new Set(priorWorkouts.map((w) => w.id!).filter(Boolean))
  const wes = await db.workoutExercises.where('exerciseId').anyOf(exerciseIds).toArray()
  const priorWes = wes.filter((we) => validWIds.has(we.workoutId))
  const weIds = priorWes.map((we) => we.id!).filter(Boolean)
  const sets = weIds.length
    ? await db.sets.where('workoutExerciseId').anyOf(weIds).toArray()
    : []

  const setsByWe = new Map<number, WorkoutSet[]>()
  for (const s of sets) {
    const arr = setsByWe.get(s.workoutExerciseId)
    if (arr) arr.push(s)
    else setsByWe.set(s.workoutExerciseId, [s])
  }

  for (const id of exerciseIds) {
    result.set(id, { hasHistory: false, bestE1RM: 0, bestRepsAtZeroWeight: 0 })
  }

  for (const we of priorWes) {
    const prev = result.get(we.exerciseId)!
    result.set(we.exerciseId, updatePRBaseline(prev, setsByWe.get(we.id!) ?? []))
  }

  return result
}

export function evaluateWorkoutPRs(
  workouts: HydratedWorkout[],
): Map<number, Set<number>> {
  const sorted = [...workouts].sort((a, b) => a.startedAt - b.startedAt)
  const baselines = new Map<number, ExercisePRBaseline>()
  const prSetsByWorkout = new Map<number, Set<number>>()

  for (const w of sorted) {
    if (w.id == null) continue
    const prSetIds = new Set<number>()
    const setsToApply = new Map<number, WorkoutSet[]>()

    for (const we of w.exercises) {
      const baseline = baselines.get(we.exerciseId) ?? {
        hasHistory: false,
        bestE1RM: 0,
        bestRepsAtZeroWeight: 0,
      }
      const prSetId = findWorkoutExercisePRSetId(we.sets, baseline)
      if (prSetId != null) prSetIds.add(prSetId)

      const existing = setsToApply.get(we.exerciseId)
      if (existing) existing.push(...we.sets)
      else setsToApply.set(we.exerciseId, [...we.sets])
    }

    for (const [exId, exSets] of setsToApply) {
      const prev = baselines.get(exId) ?? {
        hasHistory: false,
        bestE1RM: 0,
        bestRepsAtZeroWeight: 0,
      }
      baselines.set(exId, updatePRBaseline(prev, exSets))
    }

    prSetsByWorkout.set(w.id, prSetIds)
  }

  return prSetsByWorkout
}

export async function getCompletedWorkoutsHydrated(): Promise<HydratedWorkout[]> {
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
}

export function calcWeeklyStreak(
  workouts: Pick<Workout, 'startedAt'>[],
  now = Date.now(),
): number {
  if (workouts.length === 0) return 0
  const weekStarts = new Set(
    workouts.map((w) => startOfWeek(w.startedAt, { weekStartsOn: 1 }).getTime()),
  )
  let cursor = startOfWeek(now, { weekStartsOn: 1 })
  if (!weekStarts.has(cursor.getTime())) {
    cursor = subWeeks(cursor, 1)
    if (!weekStarts.has(cursor.getTime())) return 0
  }
  let streak = 0
  while (weekStarts.has(cursor.getTime())) {
    streak++
    cursor = subWeeks(cursor, 1)
  }
  return streak
}

export function calcWeeklyVolumeSeries(
  workouts: HydratedWorkout[],
  weeks = 8,
  now = Date.now(),
): Array<{ label: string; volume: number; workouts: number }> {
  const currentWeek = startOfWeek(now, { weekStartsOn: 1 })
  const buckets = new Map<number, { label: string; volume: number; workouts: number }>()
  const orderedKeys: number[] = []

  for (let i = weeks - 1; i >= 0; i--) {
    const wk = subWeeks(currentWeek, i)
    const key = wk.getTime()
    orderedKeys.push(key)
    buckets.set(key, { label: format(wk, 'MMM d'), volume: 0, workouts: 0 })
  }

  for (const w of workouts) {
    const key = startOfWeek(w.startedAt, { weekStartsOn: 1 }).getTime()
    const bucket = buckets.get(key)
    if (!bucket) continue
    bucket.workouts++
    for (const ex of w.exercises) {
      for (const s of ex.sets) {
        bucket.volume += calcSetVolume(s)
      }
    }
  }

  return orderedKeys.map((k) => {
    const b = buckets.get(k)!
    return { ...b, volume: Math.round(b.volume) }
  })
}

export function calcMuscleSetDistribution(
  workouts: HydratedWorkout[],
  days: number | null,
  now = Date.now(),
): Array<{ category: MuscleCategory; label: string; sets: number }> {
  const cutoff = days != null ? now - days * 86400000 : -Infinity
  const counts = new Map<MuscleCategory, number>()
  for (const cat of MUSCLE_CATEGORIES) counts.set(cat, 0)

  for (const w of workouts) {
    if (w.startedAt < cutoff) continue
    for (const ex of w.exercises) {
      const cat = MUSCLE_TO_CATEGORY[ex.exercise.primaryMuscle] ?? 'cardio_other'
      const workingCount = ex.sets.filter((s) => s.completed && s.type !== 'warmup').length
      counts.set(cat, (counts.get(cat) ?? 0) + workingCount)
    }
  }

  return MUSCLE_CATEGORIES.map((category) => ({
    category,
    label: MUSCLE_CATEGORY_LABELS[category],
    sets: counts.get(category) ?? 0,
  })).sort((a, b) => b.sets - a.sets)
}

export async function exportAllData() {
  const [exercises, workouts, workoutExercises, sets, routines, settings] = await Promise.all([
    db.exercises.toArray(),
    db.workouts.toArray(),
    db.workoutExercises.toArray(),
    db.sets.toArray(),
    db.routines.toArray(),
    db.settings.toArray(),
  ])
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    exercises,
    workouts,
    workoutExercises,
    sets,
    routines,
    settings,
  }
}

export function buildRoutineExercisesFromWorkout(
  exercises: HydratedWorkoutExercise[],
  existingRoutine?: Routine,
): RoutineExercise[] {
  const existingByExId = new Map<number, RoutineExercise>()
  if (existingRoutine) {
    for (const re of existingRoutine.exercises) {
      if (!existingByExId.has(re.exerciseId)) {
        existingByExId.set(re.exerciseId, re)
      }
    }
  }

  return [...exercises]
    .sort((a, b) => a.order - b.order)
    .map((we, idx) => ({
      exerciseId: we.exerciseId,
      order: idx,
      targetSets: Math.max(1, we.sets.length),
      targetReps: existingByExId.get(we.exerciseId)?.targetReps ?? '8-10',
      restSeconds: we.restSeconds,
    }))
}

export function hasRoutineChanged(
  routine: Routine,
  exercises: HydratedWorkoutExercise[],
): boolean {
  const sortedRoutine = [...routine.exercises].sort((a, b) => a.order - b.order)
  const sortedWorkout = [...exercises].sort((a, b) => a.order - b.order)

  if (sortedRoutine.length !== sortedWorkout.length) return true

  return sortedRoutine.some((re, idx) => {
    const we = sortedWorkout[idx]
    return (
      re.exerciseId !== we.exerciseId ||
      Math.max(1, re.targetSets) !== Math.max(1, we.sets.length) ||
      re.restSeconds !== we.restSeconds
    )
  })
}

export async function updateRoutineExercises(
  routineId: number,
  exercises: RoutineExercise[],
): Promise<void> {
  await db.routines.update(routineId, {
    exercises,
    updatedAt: Date.now(),
  })
}

export function getLocalDateString(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/**
 * Compute a post-workout summary from a finished workout and its hydrated exercises.
 */
export function computeWorkoutSummary(params: {
  workout: Workout
  exercises: HydratedWorkoutExercise[]
  finishedAt: number
  totalWorkoutsCompleted: number
  weeklyStreak?: number
  workoutsThisWeek?: number
  previousSessionVolume?: number | null
  unit: WeightUnit
}): WorkoutSummaryData {
  const {
    workout,
    exercises,
    finishedAt,
    totalWorkoutsCompleted,
    weeklyStreak = 0,
    workoutsThisWeek = 1,
    previousSessionVolume = null,
    unit,
  } = params
  const durationMinutes = Math.max(1, Math.round((finishedAt - workout.startedAt) / 60000))
  const allSets = exercises.flatMap((ex) => ex.sets)
  const totalVolume = allSets.reduce((sum, s) => sum + calcSetVolume(s), 0)
  const totalReps = allSets.reduce((sum, s) => sum + (s.completed ? (s.reps ?? 0) : 0), 0)
  const completion = calcWorkoutCompletion(exercises)
  const averageWorkingRPE = calcAverageWorkingRPE(allSets)

  const prs: WorkoutSummaryPR[] = []
  const muscleCounts = new Map<MuscleCategory, number>()
  let topSet: WorkoutSummaryTopSet | null = null

  for (const ex of exercises) {
    const prSetId = findWorkoutExercisePRSetId(ex.sets, ex.previousPR)
    if (prSetId != null) {
      const prSet = ex.sets.find((s) => s.id === prSetId)
      if (prSet) {
        const weight = prSet.weight ?? 0
        const reps = prSet.reps ?? 0
        prs.push({
          exerciseId: ex.exerciseId,
          exerciseName: ex.exercise.name,
          weight,
          reps,
          e1rm: calcE1RM(weight, reps),
          isBodyweightRepPR: weight === 0,
        })
      }
    }

    for (const s of ex.sets) {
      if (!s.completed || s.type === 'warmup') continue
      const weight = s.weight ?? 0
      const reps = s.reps ?? 0
      if (reps <= 0 && weight <= 0) continue
      const e1rm = calcE1RM(weight, reps)
      const isBetter =
        !topSet ||
        e1rm > topSet.e1rm ||
        (e1rm === topSet.e1rm && weight > topSet.weight) ||
        (e1rm === topSet.e1rm && weight === topSet.weight && reps > topSet.reps)
      if (isBetter) {
        topSet = {
          exerciseName: ex.exercise.name,
          weight,
          reps,
          e1rm,
          isBodyweight: weight === 0,
        }
      }
    }

    const completedExSets = ex.sets.filter((s) => s.completed).length
    if (completedExSets > 0) {
      const cat = MUSCLE_TO_CATEGORY[ex.exercise.primaryMuscle] ?? 'cardio_other'
      muscleCounts.set(cat, (muscleCounts.get(cat) ?? 0) + completedExSets)
    }
  }

  const totalMuscleSets = Array.from(muscleCounts.values()).reduce((sum, n) => sum + n, 0)
  const musclesFocused: WorkoutSummaryMuscle[] = Array.from(muscleCounts.entries())
    .map(([category, sets]) => ({
      category,
      label: MUSCLE_CATEGORY_LABELS[category],
      sets,
      percentage: totalMuscleSets > 0 ? Math.round((sets / totalMuscleSets) * 100) : 0,
    }))
    .sort((a, b) => b.sets - a.sets || a.label.localeCompare(b.label))

  return {
    workoutId: workout.id ?? 0,
    workoutName: workout.name,
    startedAt: workout.startedAt,
    finishedAt,
    durationMinutes,
    totalWorkoutsCompleted,
    weeklyStreak,
    workoutsThisWeek,
    totalVolume,
    previousSessionVolume,
    totalReps,
    completedSets: completion.completedSets,
    totalSets: completion.totalSets,
    exerciseCount: exercises.length,
    averageWorkingRPE,
    topSet,
    prs,
    musclesFocused,
    unit,
    rating: workout.rating ?? null,
  }
}
