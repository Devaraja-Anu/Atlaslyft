import type { Equipment, MuscleGroup } from '../types'

export interface SeedExerciseDef {
  name: string
  primaryMuscle: MuscleGroup
  secondaryMuscles?: MuscleGroup[]
  equipment: Equipment
}

export interface SeedRoutineDef {
  name: string
  description: string
  exercises: Array<{
    name: string
    targetSets: number
    targetReps: string
    restSeconds: number
  }>
}

/**
 * Hevy-inspired starter exercise library so users can log workouts immediately
 * without manually creating common movements.
 */
export const SEED_EXERCISES: SeedExerciseDef[] = [
  // Chest
  { name: 'Bench Press (Barbell)', primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: 'barbell' },
  { name: 'Incline Bench Press (Barbell)', primaryMuscle: 'chest', secondaryMuscles: ['shoulders', 'triceps'], equipment: 'barbell' },
  { name: 'Bench Press (Dumbbell)', primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: 'dumbbell' },
  { name: 'Incline Bench Press (Dumbbell)', primaryMuscle: 'chest', secondaryMuscles: ['shoulders', 'triceps'], equipment: 'dumbbell' },
  { name: 'Chest Fly (Dumbbell)', primaryMuscle: 'chest', equipment: 'dumbbell' },
  { name: 'Cable Crossover', primaryMuscle: 'chest', equipment: 'cable' },
  { name: 'Chest Press (Machine)', primaryMuscle: 'chest', secondaryMuscles: ['triceps'], equipment: 'machine' },
  { name: 'Pec Deck (Machine)', primaryMuscle: 'chest', equipment: 'machine' },
  { name: 'Push Up', primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: 'bodyweight' },
  { name: 'Chest Dip', primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: 'bodyweight' },

  // Back
  { name: 'Deadlift (Barbell)', primaryMuscle: 'lower_back', secondaryMuscles: ['hamstrings', 'glutes', 'upper_back'], equipment: 'barbell' },
  { name: 'Bent Over Row (Barbell)', primaryMuscle: 'upper_back', secondaryMuscles: ['lats', 'biceps'], equipment: 'barbell' },
  { name: 'Pendlay Row (Barbell)', primaryMuscle: 'upper_back', secondaryMuscles: ['lats', 'biceps'], equipment: 'barbell' },
  { name: 'Bent Over Row (Dumbbell)', primaryMuscle: 'upper_back', secondaryMuscles: ['lats', 'biceps'], equipment: 'dumbbell' },
  { name: 'Single Arm Dumbbell Row', primaryMuscle: 'lats', secondaryMuscles: ['upper_back', 'biceps'], equipment: 'dumbbell' },
  { name: 'Lat Pulldown (Cable)', primaryMuscle: 'lats', secondaryMuscles: ['biceps'], equipment: 'cable' },
  { name: 'Seated Cable Row', primaryMuscle: 'upper_back', secondaryMuscles: ['lats', 'biceps'], equipment: 'cable' },
  { name: 'Straight Arm Pulldown (Cable)', primaryMuscle: 'lats', equipment: 'cable' },
  { name: 'T-Bar Row', primaryMuscle: 'upper_back', secondaryMuscles: ['lats', 'biceps'], equipment: 'machine' },
  { name: 'Chest Supported Row (Machine)', primaryMuscle: 'upper_back', secondaryMuscles: ['lats', 'biceps'], equipment: 'machine' },
  { name: 'Pull Up', primaryMuscle: 'lats', secondaryMuscles: ['biceps', 'upper_back'], equipment: 'bodyweight' },
  { name: 'Chin Up', primaryMuscle: 'lats', secondaryMuscles: ['biceps'], equipment: 'bodyweight' },
  { name: 'Back Extension', primaryMuscle: 'lower_back', secondaryMuscles: ['glutes', 'hamstrings'], equipment: 'bodyweight' },
  { name: 'Shrug (Barbell)', primaryMuscle: 'traps', equipment: 'barbell' },
  { name: 'Shrug (Dumbbell)', primaryMuscle: 'traps', equipment: 'dumbbell' },

  // Shoulders
  { name: 'Overhead Press (Barbell)', primaryMuscle: 'shoulders', secondaryMuscles: ['triceps'], equipment: 'barbell' },
  { name: 'Seated Shoulder Press (Dumbbell)', primaryMuscle: 'shoulders', secondaryMuscles: ['triceps'], equipment: 'dumbbell' },
  { name: 'Arnold Press (Dumbbell)', primaryMuscle: 'shoulders', secondaryMuscles: ['triceps'], equipment: 'dumbbell' },
  { name: 'Lateral Raise (Dumbbell)', primaryMuscle: 'shoulders', equipment: 'dumbbell' },
  { name: 'Lateral Raise (Cable)', primaryMuscle: 'shoulders', equipment: 'cable' },
  { name: 'Front Raise (Dumbbell)', primaryMuscle: 'shoulders', equipment: 'dumbbell' },
  { name: 'Face Pull (Cable)', primaryMuscle: 'shoulders', secondaryMuscles: ['upper_back', 'traps'], equipment: 'cable' },
  { name: 'Reverse Fly (Dumbbell)', primaryMuscle: 'shoulders', secondaryMuscles: ['upper_back'], equipment: 'dumbbell' },
  { name: 'Reverse Pec Deck (Machine)', primaryMuscle: 'shoulders', secondaryMuscles: ['upper_back'], equipment: 'machine' },
  { name: 'Shoulder Press (Machine)', primaryMuscle: 'shoulders', secondaryMuscles: ['triceps'], equipment: 'machine' },

  // Arms
  { name: 'Bicep Curl (Barbell)', primaryMuscle: 'biceps', secondaryMuscles: ['forearms'], equipment: 'barbell' },
  { name: 'EZ Bar Curl', primaryMuscle: 'biceps', secondaryMuscles: ['forearms'], equipment: 'barbell' },
  { name: 'Bicep Curl (Dumbbell)', primaryMuscle: 'biceps', equipment: 'dumbbell' },
  { name: 'Hammer Curl (Dumbbell)', primaryMuscle: 'biceps', secondaryMuscles: ['forearms'], equipment: 'dumbbell' },
  { name: 'Incline Dumbbell Curl', primaryMuscle: 'biceps', equipment: 'dumbbell' },
  { name: 'Preacher Curl (Machine)', primaryMuscle: 'biceps', equipment: 'machine' },
  { name: 'Cable Curl', primaryMuscle: 'biceps', equipment: 'cable' },
  { name: 'Tricep Pushdown (Cable)', primaryMuscle: 'triceps', equipment: 'cable' },
  { name: 'Tricep Rope Pushdown', primaryMuscle: 'triceps', equipment: 'cable' },
  { name: 'Overhead Tricep Extension (Cable)', primaryMuscle: 'triceps', equipment: 'cable' },
  { name: 'Overhead Tricep Extension (Dumbbell)', primaryMuscle: 'triceps', equipment: 'dumbbell' },
  { name: 'Skullcrusher (Barbell)', primaryMuscle: 'triceps', equipment: 'barbell' },
  { name: 'Tricep Dip', primaryMuscle: 'triceps', secondaryMuscles: ['chest', 'shoulders'], equipment: 'bodyweight' },
  { name: 'Wrist Curl (Barbell)', primaryMuscle: 'forearms', equipment: 'barbell' },

  // Legs
  { name: 'Squat (Barbell)', primaryMuscle: 'quads', secondaryMuscles: ['glutes', 'hamstrings', 'lower_back'], equipment: 'barbell' },
  { name: 'Front Squat (Barbell)', primaryMuscle: 'quads', secondaryMuscles: ['glutes', 'abs'], equipment: 'barbell' },
  { name: 'Goblet Squat (Dumbbell)', primaryMuscle: 'quads', secondaryMuscles: ['glutes'], equipment: 'dumbbell' },
  { name: 'Bulgarian Split Squat (Dumbbell)', primaryMuscle: 'quads', secondaryMuscles: ['glutes'], equipment: 'dumbbell' },
  { name: 'Walking Lunge (Dumbbell)', primaryMuscle: 'quads', secondaryMuscles: ['glutes'], equipment: 'dumbbell' },
  { name: 'Leg Press (Machine)', primaryMuscle: 'quads', secondaryMuscles: ['glutes'], equipment: 'machine' },
  { name: 'Hack Squat (Machine)', primaryMuscle: 'quads', secondaryMuscles: ['glutes'], equipment: 'machine' },
  { name: 'Leg Extension (Machine)', primaryMuscle: 'quads', equipment: 'machine' },
  { name: 'Romanian Deadlift (Barbell)', primaryMuscle: 'hamstrings', secondaryMuscles: ['glutes', 'lower_back'], equipment: 'barbell' },
  { name: 'Romanian Deadlift (Dumbbell)', primaryMuscle: 'hamstrings', secondaryMuscles: ['glutes'], equipment: 'dumbbell' },
  { name: 'Lying Leg Curl (Machine)', primaryMuscle: 'hamstrings', equipment: 'machine' },
  { name: 'Seated Leg Curl (Machine)', primaryMuscle: 'hamstrings', equipment: 'machine' },
  { name: 'Hip Thrust (Barbell)', primaryMuscle: 'glutes', secondaryMuscles: ['hamstrings'], equipment: 'barbell' },
  { name: 'Glute Kickback (Cable)', primaryMuscle: 'glutes', equipment: 'cable' },
  { name: 'Standing Calf Raise (Machine)', primaryMuscle: 'calves', equipment: 'machine' },
  { name: 'Seated Calf Raise (Machine)', primaryMuscle: 'calves', equipment: 'machine' },

  // Core
  { name: 'Hanging Leg Raise', primaryMuscle: 'abs', equipment: 'bodyweight' },
  { name: 'Cable Crunch', primaryMuscle: 'abs', equipment: 'cable' },
  { name: 'Ab Wheel Rollout', primaryMuscle: 'abs', equipment: 'other' },
  { name: 'Plank', primaryMuscle: 'abs', equipment: 'bodyweight' },
  { name: 'Russian Twist', primaryMuscle: 'abs', equipment: 'bodyweight' },

  // Cardio & Full Body
  { name: 'Kettlebell Swing', primaryMuscle: 'full_body', secondaryMuscles: ['glutes', 'hamstrings', 'lower_back'], equipment: 'kettlebell' },
  { name: 'Farmer Walk', primaryMuscle: 'full_body', secondaryMuscles: ['forearms', 'traps'], equipment: 'dumbbell' },
  { name: 'Treadmill Run', primaryMuscle: 'cardio', equipment: 'machine' },
  { name: 'Rowing Machine', primaryMuscle: 'cardio', secondaryMuscles: ['upper_back', 'quads'], equipment: 'machine' },
]

export const SEED_ROUTINES: SeedRoutineDef[] = [
  {
    name: 'Push Day (PPL)',
    description: 'Chest, shoulders & triceps',
    exercises: [
      { name: 'Bench Press (Barbell)', targetSets: 4, targetReps: '6-8', restSeconds: 150 },
      { name: 'Incline Bench Press (Dumbbell)', targetSets: 3, targetReps: '8-10', restSeconds: 120 },
      { name: 'Overhead Press (Barbell)', targetSets: 3, targetReps: '6-8', restSeconds: 120 },
      { name: 'Lateral Raise (Dumbbell)', targetSets: 3, targetReps: '12-15', restSeconds: 60 },
      { name: 'Tricep Rope Pushdown', targetSets: 3, targetReps: '10-12', restSeconds: 60 },
    ],
  },
  {
    name: 'Pull Day (PPL)',
    description: 'Back, rear delts & biceps',
    exercises: [
      { name: 'Deadlift (Barbell)', targetSets: 3, targetReps: '5', restSeconds: 180 },
      { name: 'Lat Pulldown (Cable)', targetSets: 3, targetReps: '8-10', restSeconds: 90 },
      { name: 'Seated Cable Row', targetSets: 3, targetReps: '10-12', restSeconds: 90 },
      { name: 'Face Pull (Cable)', targetSets: 3, targetReps: '15-20', restSeconds: 60 },
      { name: 'Hammer Curl (Dumbbell)', targetSets: 3, targetReps: '10-12', restSeconds: 60 },
    ],
  },
  {
    name: 'Leg Day (PPL)',
    description: 'Quads, hamstrings, glutes & calves',
    exercises: [
      { name: 'Squat (Barbell)', targetSets: 4, targetReps: '5-8', restSeconds: 180 },
      { name: 'Romanian Deadlift (Barbell)', targetSets: 3, targetReps: '8-10', restSeconds: 120 },
      { name: 'Leg Press (Machine)', targetSets: 3, targetReps: '10-12', restSeconds: 90 },
      { name: 'Lying Leg Curl (Machine)', targetSets: 3, targetReps: '10-12', restSeconds: 60 },
      { name: 'Standing Calf Raise (Machine)', targetSets: 4, targetReps: '12-15', restSeconds: 60 },
    ],
  },
  {
    name: 'Upper Body',
    description: 'Balanced upper strength session',
    exercises: [
      { name: 'Bench Press (Barbell)', targetSets: 3, targetReps: '6-8', restSeconds: 120 },
      { name: 'Bent Over Row (Barbell)', targetSets: 3, targetReps: '6-8', restSeconds: 120 },
      { name: 'Seated Shoulder Press (Dumbbell)', targetSets: 3, targetReps: '8-10', restSeconds: 90 },
      { name: 'Pull Up', targetSets: 3, targetReps: '6-10', restSeconds: 90 },
      { name: 'Bicep Curl (Dumbbell)', targetSets: 2, targetReps: '10-12', restSeconds: 60 },
      { name: 'Tricep Pushdown (Cable)', targetSets: 2, targetReps: '10-12', restSeconds: 60 },
    ],
  },
  {
    name: 'Full Body Express',
    description: '30–40 min compound essentials',
    exercises: [
      { name: 'Squat (Barbell)', targetSets: 3, targetReps: '6-8', restSeconds: 150 },
      { name: 'Bench Press (Dumbbell)', targetSets: 3, targetReps: '8-10', restSeconds: 90 },
      { name: 'Seated Cable Row', targetSets: 3, targetReps: '8-10', restSeconds: 90 },
      { name: 'Lateral Raise (Dumbbell)', targetSets: 3, targetReps: '12-15', restSeconds: 60 },
    ],
  },
]
