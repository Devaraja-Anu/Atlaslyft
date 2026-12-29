import type { Equipment, MuscleCategory, MuscleGroup, SetType } from '../types'

export const MUSCLE_CATEGORY_LABELS: Record<MuscleCategory, string> = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  arms: 'Arms',
  legs: 'Legs',
  core: 'Core',
  cardio_other: 'Cardio & Full Body',
}

export const MUSCLE_CATEGORIES: MuscleCategory[] = [
  'chest',
  'back',
  'shoulders',
  'arms',
  'legs',
  'core',
  'cardio_other',
]

export const MUSCLE_TO_CATEGORY: Record<MuscleGroup, MuscleCategory> = {
  chest: 'chest',
  lats: 'back',
  upper_back: 'back',
  lower_back: 'back',
  traps: 'back',
  shoulders: 'shoulders',
  biceps: 'arms',
  triceps: 'arms',
  forearms: 'arms',
  quads: 'legs',
  hamstrings: 'legs',
  glutes: 'legs',
  calves: 'legs',
  abs: 'core',
  cardio: 'cardio_other',
  full_body: 'cardio_other',
  other: 'cardio_other',
}

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Chest',
  lats: 'Lats',
  upper_back: 'Upper Back',
  lower_back: 'Lower Back',
  traps: 'Traps',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  calves: 'Calves',
  abs: 'Abs',
  cardio: 'Cardio',
  full_body: 'Full Body',
  other: 'Other',
}

export const MUSCLE_GROUPS: MuscleGroup[] = Object.keys(MUSCLE_LABELS) as MuscleGroup[]

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  barbell: 'Barbell',
  dumbbell: 'Dumbbell',
  cable: 'Cable',
  machine: 'Machine',
  bodyweight: 'Bodyweight',
  kettlebell: 'Kettlebell',
  band: 'Band',
  other: 'Other',
}

export const EQUIPMENT_LIST: Equipment[] = Object.keys(EQUIPMENT_LABELS) as Equipment[]

export const SET_TYPE_META: Record<SetType, { label: string; short: string; colorClass: string }> = {
  normal: { label: 'Normal', short: '', colorClass: 'text-(--text)' },
  warmup: { label: 'Warmup', short: 'W', colorClass: 'text-amber-400' },
  drop: { label: 'Drop Set', short: 'D', colorClass: 'text-sky-400' },
  failure: { label: 'Failure', short: 'F', colorClass: 'text-rose-400' },
}

export const RPE_VALUES = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10] as const

export function getMuscleCategory(muscle: MuscleGroup): MuscleCategory {
  return MUSCLE_TO_CATEGORY[muscle] ?? 'cardio_other'
}
