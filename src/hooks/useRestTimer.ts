import { useCallback, useEffect, useRef, useState } from 'react'

export interface RestTimerState {
  seconds: number
  totalDuration: number
  running: boolean
  start: (duration: number) => void
  adjust: (delta: number) => void
  skip: () => void
  formatted: string
}

export function useRestTimer(): RestTimerState {
  const [seconds, setSeconds] = useState(0)
  const [totalDuration, setTotalDuration] = useState(90)
  const [running, setRunning] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!running || seconds <= 0) return
    intervalRef.current = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          setRunning(false)
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate([180, 90, 180])
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [running, seconds])

  const start = useCallback((duration: number) => {
    const safe = Math.max(10, duration)
    setTotalDuration(safe)
    setSeconds(safe)
    setRunning(true)
  }, [])

  const adjust = useCallback((delta: number) => {
    setSeconds((prev) => {
      const next = Math.max(0, prev + delta)
      if (next === 0) setRunning(false)
      return next
    })
    setTotalDuration((prev) => Math.max(10, prev + delta))
  }, [])

  const skip = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setRunning(false)
    setSeconds(0)
  }, [])

  const formatted = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

  return { seconds, totalDuration, running, start, adjust, skip, formatted }
}
