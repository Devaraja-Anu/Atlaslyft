import { useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Award,
  CheckCircle2,
  Clock,
  Dumbbell,
  Flame,
  Layers,
  Share2,
  Trophy,
  X,
  Zap,
} from 'lucide-react'
import { useToast } from '../hooks/useToast'
import { shareOrDownloadWorkoutCard } from '../lib/shareCard'
import type { WorkoutRating, WorkoutSummaryData } from '../types'
import { Btn } from './ui'

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

const RATING_OPTIONS: { value: WorkoutRating; label: string }[] = [
  { value: 'easy', label: 'Easy' },
  { value: 'solid', label: 'Solid' },
  { value: 'brutal', label: 'Brutal' },
]

export default function WorkoutSummaryModal({
  summary,
  onRate,
  onClose,
  onViewHistory,
}: {
  summary: WorkoutSummaryData | null
  onRate: (rating: WorkoutRating | null) => void
  onClose: () => void
  onViewHistory: () => void
}) {
  const toast = useToast()
  const [sharing, setSharing] = useState(false)

  const maxMuscleSets = summary
    ? Math.max(1, ...summary.musclesFocused.map((m) => m.sets))
    : 1

  const volumeDelta =
    summary && summary.previousSessionVolume != null
      ? Math.round(summary.totalVolume - summary.previousSessionVolume)
      : null

  const volumeDeltaPct =
    summary &&
    summary.previousSessionVolume != null &&
    summary.previousSessionVolume > 0 &&
    volumeDelta !== null
      ? Math.round((volumeDelta / summary.previousSessionVolume) * 100)
      : null

  const handleShare = async () => {
    if (!summary || sharing) return
    setSharing(true)
    try {
      const mode = await shareOrDownloadWorkoutCard(summary)
      toast(mode === 'shared' ? 'Workout card shared' : 'Workout card downloaded')
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      toast('Could not generate share card')
    } finally {
      setSharing(false)
    }
  }

  const content = (
    <AnimatePresence>
      {summary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            role="dialog"
            aria-modal="true"
            aria-label="Workout Summary"
            className="relative z-10 w-full max-w-md max-h-[90dvh] bg-(--border) p-px chamfer-tl shadow-2xl flex flex-col"
          >
            <div className="bg-(--surface) chamfer-tl p-5 border-t-2 border-t-(--accent) overflow-y-auto">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-(--accent)">
                    Session Complete // Log #{String(summary.totalWorkoutsCompleted).padStart(3, '0')}
                  </p>
                  <h2
                    className="mt-1 text-2xl font-black uppercase tracking-wider text-(--text) leading-tight"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {summary.workoutName}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close summary"
                  className="p-1.5 rounded-xs text-(--muted) hover:text-(--text) hover:bg-(--surface-2) cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Streak & Weekly Habit Strip */}
              <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-[10px]">
                {summary.weeklyStreak > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-(--accent)/15 border border-(--accent)/40 text-(--accent) font-bold">
                    <Zap size={10} /> {summary.weeklyStreak}W STREAK
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-(--surface-2) border border-(--border) text-(--muted)">
                  {summary.workoutsThisWeek} WORKOUT{summary.workoutsThisWeek === 1 ? '' : 'S'} THIS WEEK
                </span>
              </div>

              {/* Core Telemetry Stats */}
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="bg-(--surface-2) border border-(--border) rounded-xs p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-(--muted)">
                    <CheckCircle2 size={12} className="text-(--accent)" />
                    Workouts Done
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold text-(--text) tabular-nums">
                    {summary.totalWorkoutsCompleted}
                  </p>
                </div>

                <div className="bg-(--surface-2) border border-(--border) rounded-xs p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-(--muted)">
                    <Clock size={12} className="text-(--accent)" />
                    Duration
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold text-(--text) tabular-nums">
                    {formatDuration(summary.durationMinutes)}
                  </p>
                </div>

                <div className="bg-(--surface-2) border border-(--border) rounded-xs p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-(--muted)">
                    <Dumbbell size={12} className="text-(--accent)" />
                    Volume Moved
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold text-(--text) tabular-nums">
                    {Math.round(summary.totalVolume).toLocaleString()} {summary.unit}
                  </p>
                  {volumeDelta !== null && (
                    <p
                      className={`mt-0.5 font-mono text-[10px] tabular-nums ${
                        volumeDelta > 0
                          ? 'text-emerald-400'
                          : volumeDelta < 0
                            ? 'text-rose-400'
                            : 'text-(--muted)'
                      }`}
                    >
                      {volumeDelta > 0 ? '+' : ''}
                      {volumeDelta.toLocaleString()} {summary.unit}
                      {volumeDeltaPct !== null && ` (${volumeDeltaPct > 0 ? '+' : ''}${volumeDeltaPct}%)`} vs last
                    </p>
                  )}
                </div>

                <div className="bg-(--surface-2) border border-(--border) rounded-xs p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-(--muted)">
                    <Layers size={12} className="text-(--accent)" />
                    Sets & Reps
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold text-(--text) tabular-nums">
                    {summary.completedSets}/{summary.totalSets}
                    <span className="ml-1.5 text-[11px] font-normal text-(--muted)">
                      · {summary.totalReps} reps
                    </span>
                  </p>
                  {summary.averageWorkingRPE != null && (
                    <p className="mt-0.5 font-mono text-[10px] text-(--muted) tabular-nums">
                      Avg Working RPE {summary.averageWorkingRPE}
                    </p>
                  )}
                </div>
              </div>

              {/* Top Set Highlight */}
              {summary.topSet && (
                <div className="mt-4">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-(--muted) flex items-center gap-1.5 mb-2">
                    <Award size={12} className="text-(--accent)" />
                    Top Set
                  </p>
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xs bg-(--surface-2) border border-(--border)">
                    <span className="text-xs font-bold text-(--text) truncate">
                      {summary.topSet.exerciseName}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-(--text) shrink-0 tabular-nums">
                      {summary.topSet.isBodyweight
                        ? `${summary.topSet.reps} reps`
                        : `${summary.topSet.weight} ${summary.unit} × ${summary.topSet.reps} · e1RM ${summary.topSet.e1rm}`}
                    </span>
                  </div>
                </div>
              )}

              {/* Personal Records */}
              <div className="mt-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-(--muted) flex items-center gap-1.5">
                    <Trophy size={12} className="text-(--accent)" />
                    Personal Records
                  </p>
                  {summary.prs.length > 0 && (
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-xs bg-(--accent)/15 border border-(--accent)/40 text-(--accent)">
                      {summary.prs.length} NEW PR{summary.prs.length > 1 ? 's' : ''}
                    </span>
                  )}
                </div>

                {summary.prs.length > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    {summary.prs.map((pr) => (
                      <div
                        key={pr.exerciseId}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xs bg-(--accent)/10 border border-(--accent)/35"
                      >
                        <span className="text-xs font-bold text-(--text) truncate">
                          {pr.exerciseName}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-(--accent) shrink-0 tabular-nums">
                          {pr.isBodyweightRepPR
                            ? `${pr.reps} reps (BW)`
                            : `${pr.weight} ${summary.unit} × ${pr.reps} · e1RM ${pr.e1rm}`}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="px-3 py-2 rounded-xs bg-(--surface-2) border border-(--border) font-mono text-[11px] text-(--muted)">
                    No new PRs this session — consistency builds the next one.
                  </div>
                )}
              </div>

              {/* Muscle Groups Focused */}
              <div className="mt-4">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-(--muted) flex items-center gap-1.5 mb-2">
                  <Flame size={12} className="text-(--accent)" />
                  Muscle Groups Focused ({summary.exerciseCount} exercises)
                </p>

                {summary.musclesFocused.length > 0 ? (
                  <div className="flex flex-col gap-2 bg-(--surface-2) border border-(--border) rounded-xs p-3">
                    {summary.musclesFocused.map((m) => {
                      const pct = Math.max(8, Math.round((m.sets / maxMuscleSets) * 100))
                      return (
                        <div key={m.category}>
                          <div className="flex items-center justify-between font-mono text-[11px] mb-1">
                            <span className="text-(--text) font-semibold">{m.label}</span>
                            <span className="text-(--muted) tabular-nums">
                              {m.sets} set{m.sets === 1 ? '' : 's'} ({m.percentage}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-(--bg) rounded-xs overflow-hidden">
                            <div
                              className="h-full bg-(--accent) rounded-xs transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="px-3 py-2 rounded-xs bg-(--surface-2) border border-(--border) font-mono text-[11px] text-(--muted)">
                    No completed sets logged.
                  </div>
                )}
              </div>

              {/* Session Feel Rating */}
              <div className="mt-4">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-(--muted) mb-2">
                  Session Feel
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {RATING_OPTIONS.map((opt) => {
                    const active = summary.rating === opt.value
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onRate(active ? null : opt.value)}
                        className={`py-2 px-2 rounded-xs font-mono text-xs font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                          active
                            ? 'bg-(--accent)/15 border-(--accent) text-(--accent)'
                            : 'bg-(--surface-2) border-(--border) text-(--muted) hover:text-(--text)'
                        }`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Actions */}
              <div className="mt-5 flex items-center justify-between gap-2">
                <Btn
                  variant="ghost"
                  size="sm"
                  onClick={() => void handleShare()}
                  disabled={sharing}
                >
                  <Share2 size={14} />
                  {sharing ? 'Rendering...' : 'Share Card'}
                </Btn>
                <div className="flex items-center gap-2">
                  <Btn variant="secondary" size="sm" onClick={onViewHistory}>
                    View History
                  </Btn>
                  <Btn variant="primary" size="sm" onClick={onClose}>
                    Done
                  </Btn>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )

  if (typeof document === 'undefined') return content
  return createPortal(content, document.body)
}
