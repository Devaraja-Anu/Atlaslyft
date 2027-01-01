import { createContext } from 'react'
import type { RestTimerState } from '../hooks/useRestTimer'
import type { RoutineExercise, WorkoutSummaryData } from '../types'

export interface PendingRoutineUpdate {
  routineId: number
  routineName: string
  exercises: RoutineExercise[]
}

export interface WorkoutUIContextValue {
  minimized: boolean
  setMinimized: (value: boolean) => void
  restTimer: RestTimerState
  promptRoutineUpdate: (payload: PendingRoutineUpdate) => void
  showWorkoutSummary: (summary: WorkoutSummaryData) => void
}

export const WorkoutUIContext = createContext<WorkoutUIContextValue | null>(null)
