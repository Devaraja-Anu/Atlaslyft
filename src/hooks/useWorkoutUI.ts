import { useContext } from 'react'
import { WorkoutUIContext, type WorkoutUIContextValue } from '../providers/WorkoutUIContext'

export function useWorkoutUI(): WorkoutUIContextValue {
  const ctx = useContext(WorkoutUIContext)
  if (!ctx) {
    throw new Error('useWorkoutUI must be used within WorkoutUIProvider')
  }
  return ctx
}
