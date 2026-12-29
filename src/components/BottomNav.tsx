import { NavLink } from 'react-router-dom'
import { Dumbbell, History, LayoutTemplate, TrendingUp, User } from 'lucide-react'

const TABS = [
  { to: '/', icon: Dumbbell, label: 'Workout' },
  { to: '/routines', icon: LayoutTemplate, label: 'Routines' },
  { to: '/history', icon: History, label: 'History' },
  { to: '/progress', icon: TrendingUp, label: 'Progress' },
  { to: '/profile', icon: User, label: 'Profile' },
] as const

export default function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-(--bg)/95 backdrop-blur-xl border-t border-(--border) flex pb-[env(safe-area-inset-bottom)]">
      {TABS.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            `relative flex-1 flex flex-col items-center justify-center gap-1 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] transition-colors ${
              isActive ? 'text-(--text)' : 'text-(--muted) hover:text-(--text)'
            }`
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <span className="absolute top-0 left-2 right-2 h-[2px] bg-(--accent)" />
              )}
              <Icon
                size={16}
                strokeWidth={isActive ? 2.4 : 1.8}
                className={isActive ? 'text-(--accent)' : undefined}
              />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
