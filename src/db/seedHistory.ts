import { db } from './db'
import type { SetType } from '../types'

interface SampleSet {
  type?: SetType
  weight: number
  reps: number
  rpe?: number | null
}

interface SampleExercise {
  name: string
  restSeconds: number
  notes?: string
  sets: SampleSet[]
}

interface SampleWorkout {
  name: string
  daysAgo: number
  durationMin: number
  exercises: SampleExercise[]
}

const SAMPLE_WORKOUTS: SampleWorkout[] = [
  {
    name: 'Push Day (PPL)',
    daysAgo: 20,
    durationMin: 58,
    exercises: [
      {
        name: 'Bench Press (Barbell)',
        restSeconds: 150,
        notes: 'Controlled eccentric, pause on chest',
        sets: [
          { type: 'warmup', weight: 40, reps: 10 },
          { weight: 60, reps: 8, rpe: 7.5 },
          { weight: 60, reps: 8, rpe: 8 },
          { weight: 60, reps: 7, rpe: 8.5 },
        ],
      },
      {
        name: 'Incline Bench Press (Dumbbell)',
        restSeconds: 120,
        sets: [
          { weight: 22, reps: 10, rpe: 8 },
          { weight: 22, reps: 9, rpe: 8.5 },
          { weight: 22, reps: 8, rpe: 9 },
        ],
      },
      {
        name: 'Overhead Press (Barbell)',
        restSeconds: 120,
        sets: [
          { weight: 40, reps: 8, rpe: 8 },
          { weight: 40, reps: 7, rpe: 8.5 },
          { weight: 40, reps: 7, rpe: 9 },
        ],
      },
      {
        name: 'Lateral Raise (Dumbbell)',
        restSeconds: 60,
        sets: [
          { weight: 10, reps: 14, rpe: 8 },
          { weight: 10, reps: 13, rpe: 8.5 },
          { weight: 10, reps: 12, rpe: 9 },
        ],
      },
      {
        name: 'Tricep Rope Pushdown',
        restSeconds: 60,
        sets: [
          { weight: 25, reps: 12, rpe: 8 },
          { weight: 25, reps: 11, rpe: 8.5 },
          { weight: 25, reps: 10, rpe: 9 },
        ],
      },
    ],
  },
  {
    name: 'Pull Day (PPL)',
    daysAgo: 18,
    durationMin: 62,
    exercises: [
      {
        name: 'Deadlift (Barbell)',
        restSeconds: 180,
        sets: [
          { type: 'warmup', weight: 70, reps: 6 },
          { weight: 110, reps: 5, rpe: 8 },
          { weight: 110, reps: 5, rpe: 8.5 },
          { weight: 110, reps: 5, rpe: 8.5 },
        ],
      },
      {
        name: 'Lat Pulldown (Cable)',
        restSeconds: 90,
        sets: [
          { weight: 55, reps: 10, rpe: 8 },
          { weight: 55, reps: 10, rpe: 8.5 },
          { weight: 55, reps: 9, rpe: 9 },
        ],
      },
      {
        name: 'Seated Cable Row',
        restSeconds: 90,
        sets: [
          { weight: 50, reps: 12, rpe: 8 },
          { weight: 50, reps: 11, rpe: 8.5 },
          { weight: 50, reps: 10, rpe: 9 },
        ],
      },
      {
        name: 'Hammer Curl (Dumbbell)',
        restSeconds: 60,
        sets: [
          { weight: 14, reps: 12, rpe: 8 },
          { weight: 14, reps: 11, rpe: 8.5 },
          { weight: 14, reps: 10, rpe: 9 },
        ],
      },
    ],
  },
  {
    name: 'Leg Day (PPL)',
    daysAgo: 16,
    durationMin: 65,
    exercises: [
      {
        name: 'Squat (Barbell)',
        restSeconds: 180,
        sets: [
          { type: 'warmup', weight: 60, reps: 8 },
          { weight: 90, reps: 6, rpe: 8 },
          { weight: 90, reps: 6, rpe: 8 },
          { weight: 90, reps: 6, rpe: 8.5 },
        ],
      },
      {
        name: 'Romanian Deadlift (Barbell)',
        restSeconds: 120,
        sets: [
          { weight: 80, reps: 10, rpe: 8 },
          { weight: 80, reps: 9, rpe: 8.5 },
          { weight: 80, reps: 9, rpe: 9 },
        ],
      },
      {
        name: 'Leg Press (Machine)',
        restSeconds: 90,
        sets: [
          { weight: 140, reps: 12, rpe: 8 },
          { weight: 140, reps: 11, rpe: 8.5 },
          { weight: 140, reps: 10, rpe: 9 },
        ],
      },
    ],
  },
  {
    name: 'Push Day (PPL)',
    daysAgo: 13,
    durationMin: 60,
    exercises: [
      {
        name: 'Bench Press (Barbell)',
        restSeconds: 150,
        sets: [
          { type: 'warmup', weight: 40, reps: 10 },
          { weight: 62.5, reps: 8, rpe: 8 },
          { weight: 62.5, reps: 8, rpe: 8.5 },
          { weight: 62.5, reps: 7, rpe: 9 },
        ],
      },
      {
        name: 'Incline Bench Press (Dumbbell)',
        restSeconds: 120,
        sets: [
          { weight: 24, reps: 9, rpe: 8 },
          { weight: 24, reps: 9, rpe: 8.5 },
          { weight: 24, reps: 8, rpe: 9 },
        ],
      },
      {
        name: 'Overhead Press (Barbell)',
        restSeconds: 120,
        sets: [
          { weight: 42.5, reps: 7, rpe: 8 },
          { weight: 42.5, reps: 7, rpe: 8.5 },
          { weight: 42.5, reps: 6, rpe: 9 },
        ],
      },
      {
        name: 'Lateral Raise (Dumbbell)',
        restSeconds: 60,
        sets: [
          { weight: 10, reps: 15, rpe: 8 },
          { weight: 10, reps: 14, rpe: 8.5 },
          { weight: 10, reps: 13, rpe: 9 },
        ],
      },
    ],
  },
  {
    name: 'Pull Day (PPL)',
    daysAgo: 11,
    durationMin: 60,
    exercises: [
      {
        name: 'Deadlift (Barbell)',
        restSeconds: 180,
        sets: [
          { type: 'warmup', weight: 70, reps: 5 },
          { weight: 115, reps: 5, rpe: 8 },
          { weight: 115, reps: 5, rpe: 8.5 },
          { weight: 115, reps: 5, rpe: 9 },
        ],
      },
      {
        name: 'Lat Pulldown (Cable)',
        restSeconds: 90,
        sets: [
          { weight: 57.5, reps: 10, rpe: 8 },
          { weight: 57.5, reps: 9, rpe: 8.5 },
          { weight: 57.5, reps: 9, rpe: 9 },
        ],
      },
      {
        name: 'Seated Cable Row',
        restSeconds: 90,
        sets: [
          { weight: 52.5, reps: 11, rpe: 8 },
          { weight: 52.5, reps: 11, rpe: 8.5 },
          { weight: 52.5, reps: 10, rpe: 9 },
        ],
      },
    ],
  },
  {
    name: 'Leg Day (PPL)',
    daysAgo: 9,
    durationMin: 64,
    exercises: [
      {
        name: 'Squat (Barbell)',
        restSeconds: 180,
        sets: [
          { type: 'warmup', weight: 60, reps: 8 },
          { weight: 95, reps: 6, rpe: 8 },
          { weight: 95, reps: 6, rpe: 8.5 },
          { weight: 95, reps: 5, rpe: 9 },
        ],
      },
      {
        name: 'Romanian Deadlift (Barbell)',
        restSeconds: 120,
        sets: [
          { weight: 85, reps: 10, rpe: 8 },
          { weight: 85, reps: 9, rpe: 8.5 },
          { weight: 85, reps: 9, rpe: 9 },
        ],
      },
      {
        name: 'Leg Press (Machine)',
        restSeconds: 90,
        sets: [
          { weight: 150, reps: 12, rpe: 8 },
          { weight: 150, reps: 11, rpe: 8.5 },
          { weight: 150, reps: 10, rpe: 9 },
        ],
      },
    ],
  },
  {
    name: 'Push Day (PPL)',
    daysAgo: 6,
    durationMin: 59,
    exercises: [
      {
        name: 'Bench Press (Barbell)',
        restSeconds: 150,
        notes: 'Hit rep PR on top set',
        sets: [
          { type: 'warmup', weight: 40, reps: 10 },
          { weight: 65, reps: 8, rpe: 8 },
          { weight: 65, reps: 8, rpe: 8.5 },
          { weight: 65, reps: 8, rpe: 9.5 },
        ],
      },
      {
        name: 'Incline Bench Press (Dumbbell)',
        restSeconds: 120,
        sets: [
          { weight: 24, reps: 10, rpe: 8 },
          { weight: 24, reps: 10, rpe: 8.5 },
          { weight: 24, reps: 9, rpe: 9 },
        ],
      },
      {
        name: 'Overhead Press (Barbell)',
        restSeconds: 120,
        sets: [
          { weight: 45, reps: 7, rpe: 8.5 },
          { weight: 45, reps: 6, rpe: 8.5 },
          { weight: 45, reps: 6, rpe: 9 },
        ],
      },
      {
        name: 'Lateral Raise (Dumbbell)',
        restSeconds: 60,
        sets: [
          { weight: 12, reps: 12, rpe: 8 },
          { weight: 12, reps: 12, rpe: 8.5 },
          { weight: 12, reps: 11, rpe: 9 },
        ],
      },
      {
        name: 'Tricep Rope Pushdown',
        restSeconds: 60,
        sets: [
          { weight: 27.5, reps: 12, rpe: 8 },
          { weight: 27.5, reps: 11, rpe: 8.5 },
          { weight: 27.5, reps: 10, rpe: 9 },
        ],
      },
    ],
  },
  {
    name: 'Pull Day (PPL)',
    daysAgo: 4,
    durationMin: 61,
    exercises: [
      {
        name: 'Deadlift (Barbell)',
        restSeconds: 180,
        notes: 'Beltless top sets felt locked in',
        sets: [
          { type: 'warmup', weight: 70, reps: 5 },
          { weight: 120, reps: 5, rpe: 8 },
          { weight: 120, reps: 5, rpe: 8.5 },
          { weight: 120, reps: 5, rpe: 9 },
        ],
      },
      {
        name: 'Lat Pulldown (Cable)',
        restSeconds: 90,
        sets: [
          { weight: 60, reps: 10, rpe: 8 },
          { weight: 60, reps: 10, rpe: 8.5 },
          { weight: 60, reps: 9, rpe: 9 },
        ],
      },
      {
        name: 'Seated Cable Row',
        restSeconds: 90,
        sets: [
          { weight: 55, reps: 12, rpe: 8 },
          { weight: 55, reps: 11, rpe: 8.5 },
          { weight: 55, reps: 10, rpe: 9 },
        ],
      },
      {
        name: 'Hammer Curl (Dumbbell)',
        restSeconds: 60,
        sets: [
          { weight: 16, reps: 10, rpe: 8 },
          { weight: 16, reps: 10, rpe: 8.5 },
          { weight: 16, reps: 9, rpe: 9 },
        ],
      },
    ],
  },
  {
    name: 'Leg Day (PPL)',
    daysAgo: 2,
    durationMin: 66,
    exercises: [
      {
        name: 'Squat (Barbell)',
        restSeconds: 180,
        notes: '100kg milestone hit',
        sets: [
          { type: 'warmup', weight: 60, reps: 8 },
          { weight: 100, reps: 6, rpe: 8 },
          { weight: 100, reps: 6, rpe: 8.5 },
          { weight: 100, reps: 5, rpe: 9 },
        ],
      },
      {
        name: 'Romanian Deadlift (Barbell)',
        restSeconds: 120,
        sets: [
          { weight: 90, reps: 10, rpe: 8 },
          { weight: 90, reps: 9, rpe: 8.5 },
          { weight: 90, reps: 9, rpe: 9 },
        ],
      },
      {
        name: 'Leg Press (Machine)',
        restSeconds: 90,
        sets: [
          { weight: 160, reps: 12, rpe: 8 },
          { weight: 160, reps: 11, rpe: 8.5 },
          { weight: 160, reps: 11, rpe: 9 },
        ],
      },
      {
        name: 'Standing Calf Raise (Machine)',
        restSeconds: 60,
        sets: [
          { weight: 80, reps: 15, rpe: 8 },
          { weight: 80, reps: 14, rpe: 8.5 },
          { weight: 80, reps: 14, rpe: 9 },
        ],
      },
    ],
  },
]

/**
 * Seeds 9 completed workouts over the past 3 weeks for testing History, Progress, and Previous sets.
 */
export async function seedSampleHistory(): Promise<{ workouts: number; sets: number }> {
  const [allExercises, allRoutines] = await Promise.all([
    db.exercises.toArray(),
    db.routines.toArray(),
  ])
  const exByName = new Map(allExercises.map((e) => [e.name.toLowerCase(), e.id!]))
  const routineByName = new Map(allRoutines.map((r) => [r.name.toLowerCase(), r.id!]))

  const now = Date.now()
  let workoutCount = 0
  let setCount = 0

  await db.transaction('rw', [db.workouts, db.workoutExercises, db.sets], async () => {
    for (const sw of SAMPLE_WORKOUTS) {
      const startedAt = now - sw.daysAgo * 86_400_000
      const finishedAt = startedAt + sw.durationMin * 60_000
      const routineId = routineByName.get(sw.name.toLowerCase()) ?? null

      const workoutId = await db.workouts.add({
        name: sw.name,
        status: 'completed',
        routineId,
        startedAt,
        finishedAt,
      })
      workoutCount++

      for (let i = 0; i < sw.exercises.length; i++) {
        const se = sw.exercises[i]
        const exerciseId = exByName.get(se.name.toLowerCase())
        if (exerciseId == null) continue

        const weId = await db.workoutExercises.add({
          workoutId,
          exerciseId,
          order: i,
          restSeconds: se.restSeconds,
          notes: se.notes ?? '',
        })

        const rows = se.sets.map((s, sIdx) => ({
          workoutExerciseId: weId,
          order: sIdx,
          type: s.type ?? ('normal' as SetType),
          weight: s.weight,
          reps: s.reps,
          rpe: s.rpe ?? null,
          completed: true,
          completedAt: finishedAt - (sw.exercises.length - i) * 60_000 + sIdx * 30_000,
        }))

        await db.sets.bulkAdd(rows)
        setCount += rows.length
      }
    }
  })

  return { workouts: workoutCount, sets: setCount }
}

/**
 * Clears all workouts, workoutExercises, and sets while preserving exercises, routines, and settings.
 */
export async function clearWorkoutHistory(): Promise<void> {
  await db.transaction('rw', [db.workouts, db.workoutExercises, db.sets], async () => {
    await Promise.all([db.sets.clear(), db.workoutExercises.clear(), db.workouts.clear()])
  })
}
