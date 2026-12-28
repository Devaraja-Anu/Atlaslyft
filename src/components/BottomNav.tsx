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
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[--bg]/90 backdrop-blur-xl border-t border-[--border] flex pb-[env(safe-area-inset-bottom)]">
      {TABS.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            `flex-1 flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-bold uppercase tracking-widest transition-colors ${
              isActive ? 'text-[--accent]' : 'text-[--muted]'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon size={19} strokeWidth={isActive ? 2.4 : 1.8} />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
