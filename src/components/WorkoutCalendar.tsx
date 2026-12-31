import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Clock, Dumbbell, X } from 'lucide-react'
import {
  calcAverageWorkingRPE,
  calcSetVolume,
  getLocalDateString,
  hydrateWorkout,
} from '../db/db'
import { Card } from './ui'
import type { Workout } from '../types'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

interface WorkoutCalendarProps {
  workouts: Workout[]
  unit: string
}

/**
 * Interactive monthly calendar showing completed workout days and
 * expandable per-day workout details when a day is selected.
 */
export default function WorkoutCalendar({ workouts, unit }: WorkoutCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(new Date()))
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null)

  const workoutsByDay = useMemo(() => {
    const map = new Map<string, Workout[]>()
    for (const w of workouts) {
      const key = getLocalDateString(new Date(w.startedAt))
      const list = map.get(key)
      if (list) list.push(w)
      else map.set(key, [w])
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.startedAt - b.startedAt)
    }
    return map
  }, [workouts])

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth)
    const monthEnd = endOfMonth(currentMonth)
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 })
    const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })
    return eachDayOfInterval({ start: gridStart, end: gridEnd })
  }, [currentMonth])

  const monthWorkoutCount = useMemo(() => {
    let count = 0
    for (const w of workouts) {
      if (isSameMonth(w.startedAt, currentMonth)) count++
    }
    return count
  }, [workouts, currentMonth])

  const selectedDayWorkouts = useMemo(
    () => (selectedDateKey ? workoutsByDay.get(selectedDateKey) ?? [] : []),
    [selectedDateKey, workoutsByDay],
  )

  const dayDetails = useLiveQuery(
    async () => Promise.all(selectedDayWorkouts.map(hydrateWorkout)),
    [selectedDayWorkouts],
  )

  const handleSelectDay = (dateKey: string) => {
    setSelectedDateKey((prev) => (prev === dateKey ? null : dateKey))
  }

  return (
    <div className="flex flex-col gap-2.5">
      <Card>
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="font-bold text-sm uppercase tracking-wide text-(--text)">
              {format(currentMonth, 'MMMM yyyy')}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-(--accent) mt-0.5">
              {monthWorkoutCount} {monthWorkoutCount === 1 ? 'session' : 'sessions'}
            </p>
          </div>
          <div className="flex items-center gap-1">
            {[
              {
                label: 'Previous month',
                Icon: ChevronLeft,
                onClick: () => setCurrentMonth((m) => subMonths(m, 1)),
              },
              {
                label: 'Next month',
                Icon: ChevronRight,
                onClick: () => setCurrentMonth((m) => addMonths(m, 1)),
              },
            ].map(({ label, Icon, onClick }) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                onClick={onClick}
                className="p-px chamfer-tl-sm bg-(--border) hover:bg-(--accent)/60 transition-colors cursor-pointer group"
              >
                <span className="flex items-center justify-center p-1.5 bg-(--surface2) chamfer-tl-sm text-(--muted) group-hover:text-(--text) transition-colors">
                  <Icon size={15} />
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-1.5">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="text-center font-mono text-[10px] font-bold uppercase tracking-wider text-(--muted) py-1"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day) => {
            const inMonth = isSameMonth(day, currentMonth)
            const key = getLocalDateString(day)
            const count = workoutsByDay.get(key)?.length ?? 0
            const hasWorkout = count > 0
            const isSelected = selectedDateKey === key
            const today = isToday(day)

            let outerBg = 'bg-transparent hover:bg-(--accent)/60'
            let innerStyle = 'bg-(--surface) text-(--muted) group-hover:bg-(--surface2) group-hover:text-(--text)'
            if (!inMonth) {
              outerBg = 'bg-transparent pointer-events-none'
              innerStyle = 'bg-(--surface) text-(--muted)/25'
            } else if (isSelected) {
              outerBg = 'bg-(--accent)'
              innerStyle = 'bg-(--accent) text-[#131415] font-bold'
            } else if (hasWorkout) {
              outerBg = 'bg-(--accent)/50 hover:bg-(--accent)'
              innerStyle = 'bg-(--surface) text-(--accent) font-bold'
            } else if (today) {
              outerBg = 'bg-(--muted)/50 hover:bg-(--accent)/60'
              innerStyle = 'bg-(--surface2) text-(--text)'
            }

            return (
              <button
                key={key}
                type="button"
                disabled={!inMonth}
                onClick={() => handleSelectDay(key)}
                aria-label={`${format(day, 'MMM d, yyyy')}${hasWorkout ? `, ${count} workout${count > 1 ? 's' : ''}` : ''}`}
                className={`h-10 p-px chamfer-tl-sm transition-colors cursor-pointer group ${outerBg}`}
              >
                <span
                  className={`relative w-full h-full chamfer-tl-sm flex flex-col items-center justify-center font-mono text-xs tabular-nums transition-colors ${innerStyle}`}
                >
                  {inMonth && hasWorkout && !isSelected && (
                    <span className="absolute inset-0 bg-(--accent)/15 group-hover:bg-(--accent)/25 transition-colors pointer-events-none" />
                  )}
                  <span className="relative">{format(day, 'd')}</span>
                  {inMonth && hasWorkout && (
                    <span
                      className={`relative mt-0.5 flex gap-0.5 ${isSelected ? 'text-[#131415]' : 'text-(--accent)'}`}
                    >
                      <span className="w-1 h-1 rounded-full bg-current" />
                      {count > 1 && <span className="w-1 h-1 rounded-full bg-current" />}
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </div>
      </Card>

      <AnimatePresence initial={false}>
        {selectedDateKey && (
          <motion.div
            key={selectedDateKey}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <Card accentLeft>
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-(--border)">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-(--accent)">
                  {format(new Date(`${selectedDateKey}T00:00:00`), 'EEE, MMM d, yyyy')}
                </p>
                <button
                  type="button"
                  aria-label="Close day details"
                  onClick={() => setSelectedDateKey(null)}
                  className="p-1 text-(--muted) hover:text-(--text) cursor-pointer transition-colors"
                >
                  <X size={14} />
                </button>
              </div>

              {dayDetails === undefined ? (
                <p className="text-xs text-(--muted) py-3">Loading workout details...</p>
              ) : dayDetails.length === 0 ? (
                <p className="text-xs text-(--muted) py-3">
                  No completed workouts logged on this day.
                </p>
              ) : (
                <div className="flex flex-col gap-4 pt-3">
                  {dayDetails.map((w, wIdx) => {
                    const durationMin = w.finishedAt
                      ? Math.max(1, Math.round((w.finishedAt - w.startedAt) / 60000))
                      : 0
                    const totalVol = w.exercises.reduce(
                      (sum, ex) => sum + ex.sets.reduce((s, set) => s + calcSetVolume(set), 0),
                      0,
                    )

                    return (
                      <div
                        key={w.id}
                        className={wIdx > 0 ? 'pt-3 border-t border-(--border)' : undefined}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="font-bold text-sm uppercase tracking-wide text-(--text)">
                            {w.name}
                          </p>
                          <span className="font-mono text-[10px] text-(--muted) shrink-0">
                            {format(w.startedAt, 'h:mm a')}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[11px] text-(--muted) mt-0.5 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Clock size={11} /> {durationMin}m
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Dumbbell size={11} /> {Math.round(totalVol).toLocaleString()} {unit}
                          </span>
                        </div>

                        <div className="mt-2.5 flex flex-col gap-2.5">
                          {w.exercises.map((ex) => {
                            const completed = ex.sets.filter((s) => s.completed)
                            const avgRpe = calcAverageWorkingRPE(ex.sets)
                            return (
                              <div key={ex.id}>
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-xs font-semibold text-(--text)">
                                    {ex.exercise.name}
                                  </p>
                                  {avgRpe !== null && (
                                    <span className="text-[11px] font-mono text-(--accent) shrink-0">
                                      Avg RPE {avgRpe}
                                    </span>
                                  )}
                                </div>
                                {ex.notes && (
                                  <p className="text-[11px] text-(--muted) italic mt-0.5">
                                    {ex.notes}
                                  </p>
                                )}
                                <div className="mt-1 flex flex-wrap gap-1.5">
                                  {completed.map((s, idx) => (
                                    <span
                                      key={s.id}
                                      className="text-[11px] font-mono bg-(--surface2) border border-(--border) px-2 py-0.5 rounded-xs text-(--text) tabular-nums"
                                    >
                                      {idx + 1}: {s.weight ?? 0}
                                      {unit} × {s.reps ?? 0}
                                      {s.rpe ? ` @${s.rpe}` : ''}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
