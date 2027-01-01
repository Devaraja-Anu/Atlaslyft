import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  addExerciseToWorkout,
  addSetToExercise,
  buildRoutineExercisesFromWorkout,
  calcAverageWorkingRPE,
  calcE1RM,
  calcMuscleSetDistribution,
  calcWeeklyStreak,
  calcWeeklyVolumeSeries,
  calcWorkoutCompletion,
  computeWorkoutSummary,
  db,
  discardWorkout,
  ensureSeeded,
  evaluateWorkoutPRs,
  findWorkoutExercisePRSetId,
  finishWorkout,
  getPostWorkoutContext,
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
  updateWorkoutRating,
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

  it('tracks e1RM PRs chronologically, excludes warmups, and supports bodyweight rep PRs', async () => {
    const allEx = await db.exercises.toArray()
    const bench = allEx.find((e) => e.equipment === 'barbell') ?? allEx[0]
    const pullup = allEx.find((e) => e.equipment === 'bodyweight') ?? allEx[1]

    // Session 1: establishes baseline (warmups excluded, no PRs yet)
    const w1 = await startEmptyWorkout('Session 1')
    await db.workouts.update(w1.id!, { startedAt: 1000 })
    const we1 = await addExerciseToWorkout(w1.id!, bench.id!, 2)
    const s1 = await db.sets.where('workoutExerciseId').equals(we1.id!).sortBy('order')
    await updateSet(s1[0].id!, { type: 'warmup', weight: 150, reps: 5, completed: true })
    await updateSet(s1[1].id!, { type: 'normal', weight: 100, reps: 5, completed: true }) // e1RM 116.7

    const we1Bw = await addExerciseToWorkout(w1.id!, pullup.id!, 1)
    const s1Bw = await db.sets.where('workoutExerciseId').equals(we1Bw.id!).sortBy('order')
    await updateSet(s1Bw[0].id!, { type: 'normal', weight: 0, reps: 8, completed: true })
    await finishWorkout(w1.id!)

    // Session 2: beats bench e1RM (peak set only) and bodyweight reps
    const w2 = await startEmptyWorkout('Session 2')
    await db.workouts.update(w2.id!, { startedAt: 2000 })
    const we2 = await addExerciseToWorkout(w2.id!, bench.id!, 2)
    const s2 = await db.sets.where('workoutExerciseId').equals(we2.id!).sortBy('order')
    await updateSet(s2[0].id!, { type: 'normal', weight: 100, reps: 6, completed: true }) // e1RM 120
    await updateSet(s2[1].id!, { type: 'normal', weight: 105, reps: 5, completed: true }) // e1RM 122.5 (peak)

    const we2Bw = await addExerciseToWorkout(w2.id!, pullup.id!, 1)
    const s2Bw = await db.sets.where('workoutExerciseId').equals(we2Bw.id!).sortBy('order')
    await updateSet(s2Bw[0].id!, { type: 'normal', weight: 0, reps: 10, completed: true })

    const hydratedW2 = await hydrateWorkout((await db.workouts.get(w2.id!))!)
    expect(hydratedW2.exercises[0].previousPR).toEqual({
      hasHistory: true,
      bestE1RM: calcE1RM(100, 5),
      bestRepsAtZeroWeight: 0,
    })
    expect(
      findWorkoutExercisePRSetId(hydratedW2.exercises[0].sets, hydratedW2.exercises[0].previousPR),
    ).toBe(s2[1].id!)
    expect(
      findWorkoutExercisePRSetId(hydratedW2.exercises[1].sets, hydratedW2.exercises[1].previousPR),
    ).toBe(s2Bw[0].id!)

    await finishWorkout(w2.id!)

    const hydratedW1 = await hydrateWorkout((await db.workouts.get(w1.id!))!)
    const prMap = evaluateWorkoutPRs([hydratedW2, hydratedW1])
    expect(prMap.get(w1.id!)?.size).toBe(0)
    expect([...(prMap.get(w2.id!) ?? [])].sort()).toEqual([s2[1].id!, s2Bw[0].id!].sort())
  })

  it('computes weekly streak, weekly volume series, and muscle set distribution', async () => {
    const day = 86400000
    const now = new Date('2026-12-30T12:00:00').getTime() // Wednesday

    expect(
      calcWeeklyStreak(
        [
          { startedAt: now - 7 * day },
          { startedAt: now - 14 * day },
        ],
        now,
      ),
    ).toBe(2)

    expect(
      calcWeeklyStreak(
        [
          { startedAt: now },
          { startedAt: now - 7 * day },
          { startedAt: now - 21 * day }, // gap at -14d
        ],
        now,
      ),
    ).toBe(2)

    const allEx = await db.exercises.toArray()
    const chestEx = allEx.find((e) => e.primaryMuscle === 'chest')!
    const w = await startEmptyWorkout('Chest Day')
    await db.workouts.update(w.id!, { startedAt: now - 2 * day })
    const we = await addExerciseToWorkout(w.id!, chestEx.id!, 2)
    const sets = await db.sets.where('workoutExerciseId').equals(we.id!).sortBy('order')
    await updateSet(sets[0].id!, { type: 'warmup', weight: 40, reps: 10, completed: true })
    await updateSet(sets[1].id!, { type: 'normal', weight: 80, reps: 10, completed: true })
    await finishWorkout(w.id!)

    const hydrated = await hydrateWorkout((await db.workouts.get(w.id!))!)
    const weekly = calcWeeklyVolumeSeries([hydrated], 4, now)
    expect(weekly).toHaveLength(4)
    expect(weekly[3].volume).toBe(40 * 10 + 80 * 10)
    expect(weekly[3].workouts).toBe(1)

    const muscles = calcMuscleSetDistribution([hydrated], 7, now)
    const chest = muscles.find((m) => m.category === 'chest')!
    expect(chest.sets).toBe(1) // warmup excluded from working sets
  })

  it('computes post-workout summary with PRs, volume delta, top set, streak, rating, and muscle percentages', async () => {
    const allEx = await db.exercises.toArray()
    const chestEx = allEx.find((e) => e.primaryMuscle === 'chest')!
    const backEx = allEx.find((e) => e.primaryMuscle === 'lats')!

    // Prior completed workout with same name to establish PR baseline and previous volume
    const w1 = await startEmptyWorkout('Upper Power')
    await db.workouts.update(w1.id!, { startedAt: Date.now() - 2 * 86400000 })
    const we1 = await addExerciseToWorkout(w1.id!, chestEx.id!, 1)
    const s1 = await db.sets.where('workoutExerciseId').equals(we1.id!).sortBy('order')
    await updateSet(s1[0].id!, { weight: 80, reps: 5, rpe: 8, completed: true })
    await finishWorkout(w1.id!)

    // Second workout beats chest PR, logs back sets, and has 1 incomplete set
    const startMs = Date.now() - 45 * 60000
    const w2 = await startEmptyWorkout('Upper Power')
    await db.workouts.update(w2.id!, { startedAt: startMs })
    const we2Chest = await addExerciseToWorkout(w2.id!, chestEx.id!, 2)
    const we2Back = await addExerciseToWorkout(w2.id!, backEx.id!, 1)

    const chestSets = await db.sets.where('workoutExerciseId').equals(we2Chest.id!).sortBy('order')
    await updateSet(chestSets[0].id!, { weight: 100, reps: 5, rpe: 9, completed: true })
    await updateSet(chestSets[1].id!, { weight: 90, reps: 5, rpe: 8, completed: false })

    const backSets = await db.sets.where('workoutExerciseId').equals(we2Back.id!).sortBy('order')
    await updateSet(backSets[0].id!, { weight: 60, reps: 10, rpe: 8, completed: true })

    const hydrated = await hydrateWorkout((await db.workouts.get(w2.id!))!)
    const finishedAt = await finishWorkout(w2.id!)
    const context = await getPostWorkoutContext(hydrated)

    const summary = computeWorkoutSummary({
      workout: hydrated,
      exercises: hydrated.exercises,
      finishedAt,
      totalWorkoutsCompleted: context.totalWorkoutsCompleted,
      weeklyStreak: context.weeklyStreak,
      workoutsThisWeek: context.workoutsThisWeek,
      previousSessionVolume: context.previousSessionVolume,
      unit: 'kg',
    })

    expect(summary.totalWorkoutsCompleted).toBe(2)
    expect(summary.weeklyStreak).toBeGreaterThanOrEqual(1)
    expect(summary.workoutsThisWeek).toBeGreaterThanOrEqual(1)
    expect(summary.durationMinutes).toBeGreaterThanOrEqual(45)
    expect(summary.totalVolume).toBe(100 * 5 + 60 * 10)
    expect(summary.previousSessionVolume).toBe(80 * 5)
    expect(summary.totalReps).toBe(15)
    expect(summary.completedSets).toBe(2)
    expect(summary.totalSets).toBe(3)
    expect(summary.exerciseCount).toBe(2)
    expect(summary.averageWorkingRPE).toBe(8.5)
    expect(summary.topSet?.exerciseName).toBe(chestEx.name)
    expect(summary.topSet?.weight).toBe(100)
    expect(summary.prs).toHaveLength(1)
    expect(summary.prs[0].exerciseName).toBe(chestEx.name)
    expect(summary.musclesFocused.map((m) => m.category)).toEqual(['back', 'chest'])
    expect(summary.musclesFocused.map((m) => m.percentage)).toEqual([50, 50])

    await updateWorkoutRating(w2.id!, 'solid')
    const updated = await db.workouts.get(w2.id!)
    expect(updated?.rating).toBe('solid')
  })
})
