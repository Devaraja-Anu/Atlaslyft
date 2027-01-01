export type MuscleGroup =
  | 'chest'
  | 'lats'
  | 'upper_back'
  | 'lower_back'
  | 'traps'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'abs'
  | 'cardio'
  | 'full_body'
  | 'other'

export type MuscleCategory =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'arms'
  | 'legs'
  | 'core'
  | 'cardio_other'

export type Equipment =
  | 'barbell'
  | 'dumbbell'
  | 'cable'
  | 'machine'
  | 'bodyweight'
  | 'kettlebell'
  | 'band'
  | 'other'

export type WeightUnit = 'kg' | 'lbs'
export type SetType = 'normal' | 'warmup' | 'drop' | 'failure'
export type WorkoutStatus = 'active' | 'completed'
export type WorkoutRating = 'easy' | 'solid' | 'brutal'

export interface Exercise {
  id?: number
  name: string
  primaryMuscle: MuscleGroup
  secondaryMuscles?: MuscleGroup[]
  equipment: Equipment
  isCustom: boolean
  createdAt: number
}

export interface Workout {
  id?: number
  name: string
  status: WorkoutStatus
  routineId: number | null
  startedAt: number
  finishedAt: number | null
  rating?: WorkoutRating | null
}

export interface WorkoutExercise {
  id?: number
  workoutId: number
  exerciseId: number
  order: number
  restSeconds: number
  notes: string
}

export interface WorkoutSet {
  id?: number
  workoutExerciseId: number
  order: number
  type: SetType
  weight: number | null
  reps: number | null
  rpe: number | null
  completed: boolean
  completedAt: number | null
}

export interface RoutineExercise {
  exerciseId: number
  order: number
  targetSets: number
  targetReps: string
  restSeconds: number
}

export interface Routine {
  id?: number
  name: string
  description: string
  isPreset: boolean
  exercises: RoutineExercise[]
  createdAt: number
  updatedAt: number
}

export interface AppSettings {
  key: 'preferences'
  unit: WeightUnit
  defaultRestSeconds: number
}

export interface ExercisePRBaseline {
  hasHistory: boolean
  bestE1RM: number
  bestRepsAtZeroWeight: number
}

export interface HydratedWorkoutExercise extends WorkoutExercise {
  exercise: Exercise
  sets: WorkoutSet[]
  previousSets: WorkoutSet[]
  previousPR?: ExercisePRBaseline
}

export interface HydratedWorkout extends Workout {
  exercises: HydratedWorkoutExercise[]
}

export interface PRData {
  bestWeight: number
  bestVolume: number
  bestE1RM: number
}

export interface WorkoutSummaryPR {
  exerciseId: number
  exerciseName: string
  weight: number
  reps: number
  e1rm: number
  isBodyweightRepPR: boolean
}

export interface WorkoutSummaryMuscle {
  category: MuscleCategory
  label: string
  sets: number
  percentage: number
}

export interface WorkoutSummaryTopSet {
  exerciseName: string
  weight: number
  reps: number
  e1rm: number
  isBodyweight: boolean
}

export interface WorkoutSummaryData {
  workoutId: number
  workoutName: string
  startedAt: number
  finishedAt: number
  durationMinutes: number
  totalWorkoutsCompleted: number
  weeklyStreak: number
  workoutsThisWeek: number
  totalVolume: number
  previousSessionVolume: number | null
  totalReps: number
  completedSets: number
  totalSets: number
  exerciseCount: number
  averageWorkingRPE: number | null
  topSet: WorkoutSummaryTopSet | null
  prs: WorkoutSummaryPR[]
  musclesFocused: WorkoutSummaryMuscle[]
  unit: WeightUnit
  rating: WorkoutRating | null
}
