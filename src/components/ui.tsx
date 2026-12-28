import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg' | 'icon'
}

export function Btn({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...rest
}: BtnProps) {
  const variants = {
    primary: 'bg-[--accent] text-[#080810] font-bold hover:brightness-110 active:scale-[0.98]',
    secondary: 'bg-[--surface2] border border-[--border] text-[--text] font-semibold hover:bg-white/10',
    ghost: 'bg-transparent text-[--muted] hover:text-[--text] hover:bg-white/5 font-semibold',
    danger: 'bg-rose-500/15 border border-rose-500/30 text-rose-400 font-semibold hover:bg-rose-500/25',
  }
  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm rounded-xl',
    lg: 'px-5 py-3.5 text-base rounded-2xl',
    icon: 'p-2 rounded-xl',
  }
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`bg-[--surface] border border-[--border] rounded-2xl p-4 ${className}`}>
      {children}
    </div>
  )
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[--muted] mt-5 mb-2.5">
      {children}
    </h2>
  )
}

export function Input({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full bg-[--surface2] border border-[--border] rounded-xl px-3 py-2 text-sm text-[--text] placeholder:text-[--muted]/60 focus:outline-none focus:border-[--accent] ${className}`}
      {...rest}
    />
  )
}

export function EmptyState({
  icon,
  title,
  subtitle,
  action,
}: {
  icon: ReactNode
  title: string
  subtitle: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 border border-dashed border-[--border] rounded-2xl bg-[--surface]/40">
      <div className="text-[--muted] mb-3">{icon}</div>
      <p className="text-base font-bold text-[--text]">{title}</p>
      <p className="text-sm text-[--muted] mt-1 max-w-xs">{subtitle}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            className="relative z-10 w-full max-w-lg max-h-[88dvh] flex flex-col bg-[--surface] border border-[--border] rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[--border]">
              <h3
                className="text-xl font-black uppercase tracking-wider"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {title}
              </h3>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-[--muted] hover:text-[--text] hover:bg-white/5 cursor-pointer"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto p-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
