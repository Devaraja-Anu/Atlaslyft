import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  addExerciseToWorkout,
  addSetToExercise,
  buildRoutineExercisesFromWorkout,
  calcAverageWorkingRPE,
  calcE1RM,
  calcWorkoutCompletion,
  db,
  discardWorkout,
  ensureSeeded,
  finishWorkout,
  getPreviousExerciseSets,
  getPR,
  hasRoutineChanged,
  hydrateWorkout,
  removeWorkoutExercise,
  reorderWorkoutExercises,
  startEmptyWorkout,
  startWorkoutFromRoutine,
  updateRoutineExercises,
  updateSet,
} from './db'
import { exportAllData } from './db'
import { clearWorkoutHistory, seedSampleHistory } from './seedHistory'
import { importJSONText } from '../lib/export'

describe('AtlaslyftDB', () => {
  beforeEach(async () => {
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
      },
    )
    await ensureSeeded()
  })

  it('seeds Hevy-style exercises and preset routines idempotently', async () => {
    const exCount = await db.exercises.count()
    const rCount = await db.routines.count()
    expect(exCount).toBeGreaterThan(50)
    expect(rCount).toBeGreaterThanOrEqual(5)

    await ensureSeeded()
    expect(await db.exercises.count()).toBe(exCount)
    expect(await db.routines.count()).toBe(rCount)
  })

  it('supports 1-click empty workout start, set logging, completion %, and finish', async () => {
    const w = await startEmptyWorkout('Push Session')
    expect(w.status).toBe('active')

    const bench = (await db.exercises.where('name').equals('Bench Press (Barbell)').first())!
    const we = await addExerciseToWorkout(w.id!, bench.id!, 2)

    const sets = await db.sets.where('workoutExerciseId').equals(we.id!).sortBy('order')
    expect(sets).toHaveLength(2)

    await updateSet(sets[0].id!, { weight: 80, reps: 8, rpe: 8, completed: true })
    const hydrated = await hydrateWorkout(w)
    const comp = calcWorkoutCompletion(hydrated.exercises)
    expect(comp).toEqual({ completedSets: 1, totalSets: 2, percent: 50 })

    await finishWorkout(w.id!)
    const finished = await db.workouts.get(w.id!)
    expect(finished?.status).toBe('completed')
    expect(finished?.finishedAt).not.toBeNull()
  })

  it('supports 1-click start from routine and discard', async () => {
    const routine = (await db.routines.toArray())[0]
    const w = await startWorkoutFromRoutine(routine.id!)
    expect(w.routineId).toBe(routine.id!)

    const hydrated = await hydrateWorkout(w)
    expect(hydrated.exercises.length).toBe(routine.exercises.length)

    await discardWorkout(w.id!)
    expect(await db.workouts.count()).toBe(0)
    expect(await db.workoutExercises.count()).toBe(0)
    expect(await db.sets.count()).toBe(0)
  })

  it('loads previous sets by order and calculates Avg Working RPE & PRs', async () => {
    const bench = (await db.exercises.where('name').equals('Bench Press (Barbell)').first())!

    const w1 = await startEmptyWorkout('Session 1')
    await db.workouts.update(w1.id!, { startedAt: 1000 })
    const we1 = await addExerciseToWorkout(w1.id!, bench.id!, 1)
    await addSetToExercise(we1.id!, 'normal')
    const s1 = await db.sets.where('workoutExerciseId').equals(we1.id!).sortBy('order')
    await updateSet(s1[0].id!, { type: 'warmup', weight: 40, reps: 10, rpe: 5, completed: true })
    await updateSet(s1[1].id!, { type: 'normal', weight: 80, reps: 8, rpe: 8.5, completed: true })
    await finishWorkout(w1.id!)

    const prev = await getPreviousExerciseSets(bench.id!, 5000)
    expect(prev).toHaveLength(2)
    expect(prev[1].weight).toBe(80)
    expect(prev[1].reps).toBe(8)

    expect(calcAverageWorkingRPE(prev)).toBe(8.5)
    expect(calcE1RM(80, 8)).toBe(101.3)

    const pr = await getPR(bench.id!)
    expect(pr.bestWeight).toBe(80)
    expect(pr.bestE1RM).toBe(101.3)
  })

  it('round-trips JSON backup export and restore', async () => {
    const w = await startEmptyWorkout('Backup Test')
    const bench = (await db.exercises.where('name').equals('Bench Press (Barbell)').first())!
    const we = await addExerciseToWorkout(w.id!, bench.id!, 1)
    const sets = await db.sets.where('workoutExerciseId').equals(we.id!).toArray()
    await updateSet(sets[0].id!, { weight: 100, reps: 5, completed: true })
    await finishWorkout(w.id!)

    const snapshot = await exportAllData()
    await db.workouts.clear()
    await db.workoutExercises.clear()
    await db.sets.clear()

    const res = await importJSONText(JSON.stringify(snapshot))
    expect(res.workouts).toBe(1)
    expect(res.sets).toBe(1)
  })

  it('seeds and clears sample workout history', async () => {
    const res = await seedSampleHistory()
    expect(res.workouts).toBe(9)
    expect(res.sets).toBeGreaterThan(80)
    expect(await db.workouts.where('status').equals('completed').count()).toBe(9)

    await clearWorkoutHistory()
    expect(await db.workouts.count()).toBe(0)
    expect(await db.sets.count()).toBe(0)
  })

  it('reorders workout exercises', async () => {
    const w = await startEmptyWorkout('Reorder Test')
    const allEx = await db.exercises.toArray()
    const we1 = await addExerciseToWorkout(w.id!, allEx[0].id!, 1)
    const we2 = await addExerciseToWorkout(w.id!, allEx[1].id!, 1)

    await reorderWorkoutExercises([we2.id!, we1.id!])

    const hydrated = await hydrateWorkout(w)
    expect(hydrated.exercises.map((e) => e.id)).toEqual([we2.id!, we1.id!])
  })

  it('detects routine changes and updates routine exercises from a workout', async () => {
    const routine = (await db.routines.toArray())[0]
    const w = await startWorkoutFromRoutine(routine.id!)
    const initialHydrated = await hydrateWorkout(w)
    expect(hasRoutineChanged(routine, initialHydrated.exercises)).toBe(false)

    await removeWorkoutExercise(initialHydrated.exercises[0].id!)
    const modifiedHydrated = await hydrateWorkout(w)
    expect(hasRoutineChanged(routine, modifiedHydrated.exercises)).toBe(true)

    const nextExercises = buildRoutineExercisesFromWorkout(modifiedHydrated.exercises, routine)
    await updateRoutineExercises(routine.id!, nextExercises)

    const updatedRoutine = (await db.routines.get(routine.id!))!
    expect(updatedRoutine.exercises.length).toBe(routine.exercises.length - 1)
    expect(hasRoutineChanged(updatedRoutine, modifiedHydrated.exercises)).toBe(false)
  })
})
