import { useState, type ReactNode } from 'react'
import { ConfirmDialog } from '../components/ui'
import { updateRoutineExercises } from '../db/db'
import { useRestTimer } from '../hooks/useRestTimer'
import { useToast } from '../hooks/useToast'
import { WorkoutUIContext, type PendingRoutineUpdate } from './WorkoutUIContext'

export function WorkoutUIProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [minimized, setMinimized] = useState(false)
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

  return (
    <WorkoutUIContext.Provider
      value={{
        minimized,
        setMinimized,
        restTimer,
        promptRoutineUpdate: setPendingRoutineUpdate,
      }}
    >
      {children}
      <ConfirmDialog
        open={pendingRoutineUpdate !== null}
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
