import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ConfirmDialog } from '../components/ui'
import WorkoutSummaryModal from '../components/WorkoutSummaryModal'
import { updateRoutineExercises, updateWorkoutRating } from '../db/db'
import { useRestTimer } from '../hooks/useRestTimer'
import { useToast } from '../hooks/useToast'
import type { WorkoutRating, WorkoutSummaryData } from '../types'
import { WorkoutUIContext, type PendingRoutineUpdate } from './WorkoutUIContext'

export function WorkoutUIProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const navigate = useNavigate()
  const [minimized, setMinimized] = useState(false)
  const [workoutSummary, setWorkoutSummary] = useState<WorkoutSummaryData | null>(null)
  const [pendingRoutineUpdate, setPendingRoutineUpdate] = useState<PendingRoutineUpdate | null>(
    null,
  )
  const restTimer = useRestTimer()

  const handleConfirmRoutineUpdate = async () => {
    if (!pendingRoutineUpdate) return
    await updateRoutineExercises(pendingRoutineUpdate.routineId, pendingRoutineUpdate.exercises)
    toast(`Updated "${pendingRoutineUpdate.routineName}"`)
    setPendingRoutineUpdate(null)
  }

  const handleRateWorkout = async (rating: WorkoutRating | null) => {
    if (!workoutSummary) return
    await updateWorkoutRating(workoutSummary.workoutId, rating)
    setWorkoutSummary((prev) => (prev ? { ...prev, rating } : null))
  }

  return (
    <WorkoutUIContext.Provider
      value={{
        minimized,
        setMinimized,
        restTimer,
        promptRoutineUpdate: setPendingRoutineUpdate,
        showWorkoutSummary: setWorkoutSummary,
      }}
    >
      {children}
      <WorkoutSummaryModal
        summary={workoutSummary}
        onRate={(rating) => void handleRateWorkout(rating)}
        onClose={() => setWorkoutSummary(null)}
        onViewHistory={() => {
          setWorkoutSummary(null)
          navigate('/history')
        }}
      />
      <ConfirmDialog
        open={pendingRoutineUpdate !== null && workoutSummary === null}
        onClose={() => setPendingRoutineUpdate(null)}
        onConfirm={() => void handleConfirmRoutineUpdate()}
        title="Update Program?"
        message={`You modified exercises or sets during this session. Save this version as the new "${pendingRoutineUpdate?.routineName ?? 'program'}"?`}
        confirmLabel="Update Program"
        cancelLabel="Keep Original"
        variant="primary"
      />
    </WorkoutUIContext.Provider>
  )
}
