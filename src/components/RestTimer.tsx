import { AnimatePresence, motion } from 'framer-motion'
import { Minus, Plus, SkipForward } from 'lucide-react'
import { Btn } from './ui'
import type { RestTimerState } from '../hooks/useRestTimer'

export default function RestTimer({ timer }: { timer: RestTimerState }) {
  const { running, seconds, totalDuration, formatted, adjust, skip } = timer
  const pct = totalDuration > 0 ? Math.min(100, (seconds / totalDuration) * 100) : 0

  return (
    <AnimatePresence>
      {running && (
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          className="fixed bottom-16 left-3 right-3 z-30 max-w-lg mx-auto bg-(--border) p-px chamfer-tl shadow-2xl"
        >
          <div className="bg-(--surface) chamfer-tl p-3 border-l-[3px] border-l-(--accent)">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className="text-xl font-bold text-(--accent) tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {formatted}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-(--muted) font-bold">
                  Rest Timer
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <Btn variant="secondary" size="sm" onClick={() => adjust(-15)} title="-15s">
                  <Minus size={12} /> 15s
                </Btn>
                <Btn variant="secondary" size="sm" onClick={() => adjust(15)} title="+15s">
                  <Plus size={12} /> 15s
                </Btn>
                <Btn variant="primary" size="sm" onClick={skip}>
                  <SkipForward size={13} /> Skip
                </Btn>
              </div>
            </div>

            <div className="mt-2 h-1 w-full bg-(--surface2) overflow-hidden">
              <div
                className="h-full bg-(--accent) transition-all duration-1000 ease-linear"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
