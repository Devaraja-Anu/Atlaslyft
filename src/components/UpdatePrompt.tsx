import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { RefreshCw, X } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { getActiveWorkout } from '../db/db'

const UPDATE_CHECK_THROTTLE_MS = 60_000

/**
 * Slim, dismissible PWA update bar that checks for updates when returning
 * to the foreground and stays hidden while a workout is active.
 */
export default function UpdatePrompt() {
  const [dismissed, setDismissed] = useState(false)
  const registrationRef = useRef<ServiceWorkerRegistration | undefined>(undefined)
  const lastCheckRef = useRef(0)

  const activeWorkout = useLiveQuery(() => getActiveWorkout(), [])

  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      registrationRef.current = registration
    },
  })

  useEffect(() => {
    const checkForUpdate = () => {
      if (document.visibilityState !== 'visible') return
      const now = Date.now()
      if (now - lastCheckRef.current < UPDATE_CHECK_THROTTLE_MS) return
      lastCheckRef.current = now
      void registrationRef.current?.update()
    }

    document.addEventListener('visibilitychange', checkForUpdate)
    return () => document.removeEventListener('visibilitychange', checkForUpdate)
  }, [])

  if (!needRefresh || dismissed || activeWorkout) return null

  return (
    <div className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] left-3 right-3 z-30 max-w-lg mx-auto bg-(--border) p-px chamfer-tl shadow-2xl">
      <div className="bg-(--surface2) chamfer-tl px-3.5 py-2 flex items-center justify-between gap-2 border-l-[3px] border-l-(--accent)">
        <div className="min-w-0 flex items-center gap-2">
          <RefreshCw size={13} className="text-(--accent) shrink-0" />
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-(--text) truncate">
            Update Ready
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void updateServiceWorker(true)}
            className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#131415] bg-(--accent) px-3 py-1 chamfer-tl-sm cursor-pointer hover:brightness-110 transition-all"
          >
            Reload
          </button>
          <button
            type="button"
            aria-label="Dismiss update notification"
            onClick={() => setDismissed(true)}
            className="p-1 text-(--muted) hover:text-(--text) cursor-pointer transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}
