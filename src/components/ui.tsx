import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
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
  const sizes = {
    sm: 'px-3 py-1.5 text-[11px] font-mono',
    md: 'px-4 py-2.5 text-xs font-mono',
    lg: 'px-5 py-3.5 text-sm font-mono',
    icon: 'p-2',
  }

  if (variant === 'secondary' || variant === 'danger') {
    const outerColor = variant === 'danger' ? 'bg-rose-500/40' : 'bg-(--border)'
    const innerStyle =
      variant === 'danger'
        ? 'bg-[#251518] text-rose-400 hover:bg-rose-500/20'
        : 'bg-(--surface2) text-(--text) hover:bg-white/10'

    return (
      <button
        className={`inline-flex items-stretch justify-center transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] chamfer-tl-sm p-px ${outerColor} ${className}`}
        {...rest}
      >
        <span
          className={`flex-1 inline-flex items-center justify-center gap-2 font-bold uppercase tracking-wider chamfer-tl-sm transition-colors ${innerStyle} ${sizes[size]}`}
        >
          {children}
        </span>
      </button>
    )
  }

  const variants = {
    primary:
      'bg-(--accent) text-[#131415] font-bold uppercase tracking-wider hover:brightness-110 active:scale-[0.98] chamfer-tl-sm',
    ghost:
      'bg-transparent text-(--muted) hover:text-(--text) hover:bg-white/5 font-semibold uppercase tracking-wider rounded-xs',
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

export function Card({
  children,
  className = '',
  outerClassName = '',
  accentLeft = false,
}: {
  children: ReactNode
  className?: string
  outerClassName?: string
  accentLeft?: boolean
}) {
  return (
    <div
      className={`relative bg-(--border) p-px chamfer-tl ${accentLeft ? 'border-l-[3px] border-l-(--accent)' : ''} ${outerClassName}`}
    >
      <div className={`bg-(--surface) chamfer-tl p-4 ${className}`}>{children}</div>
    </div>
  )
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-(--muted) mt-5 mb-2.5">
      {children}
    </h2>
  )
}

export function CrosshairDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span className="font-mono text-xs leading-none text-(--accent) select-none">+</span>
      <div className="h-px flex-1 bg-(--border)" />
      <span className="font-mono text-xs leading-none text-(--accent) select-none">+</span>
    </div>
  )
}

export function TelemetryHeader({
  eyebrow = 'ATLASLYFT / TRAINING SYSTEM',
  rightTag,
  title,
  subtitle,
  rightSlot,
  children,
}: {
  eyebrow?: string
  rightTag?: string
  title: ReactNode
  subtitle?: ReactNode
  rightSlot?: ReactNode
  children?: ReactNode
}) {
  return (
    <header className="sticky top-0 z-20 bg-(--bg)/95 backdrop-blur-xl border-b border-(--border)">
      {/* Top safety-orange edge + right hazard stripes */}
      <div className="relative h-[3px] w-full bg-(--accent)">
        <div className="absolute right-0 top-[3px] w-28 h-2.5 hazard-stripes opacity-90 pointer-events-none" />
      </div>

      <div className="px-4 pt-3 pb-3 max-w-2xl mx-auto">
        <div className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-(--border)">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-(--accent)">
            {eyebrow}
          </span>
          {rightTag && (
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-(--muted)">
              {rightTag}
            </span>
          )}
        </div>

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {typeof title === 'string' ? (
              <h1
                className="text-3xl font-black uppercase tracking-wider leading-none text-(--text)"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {title}
              </h1>
            ) : (
              title
            )}
            {subtitle && (
              <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-(--muted)">
                {subtitle}
              </div>
            )}
          </div>
          {rightSlot && <div className="shrink-0">{rightSlot}</div>}
        </div>

        {children}
      </div>
    </header>
  )
}

export function Input({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full bg-(--surface2) border border-(--border) rounded-xs px-3 py-2 text-sm text-(--text) placeholder:text-(--muted)/60 focus:outline-none focus:border-(--accent) ${className}`}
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
    <div className="flex flex-col items-center justify-center text-center py-10 px-6 border border-dashed border-(--border) bg-(--surface)/50 chamfer-tl">
      <div className="text-(--muted) mb-3">{icon}</div>
      <p
        className="text-lg font-black uppercase tracking-wider text-(--text)"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {title}
      </p>
      <p className="text-xs font-mono text-(--muted) mt-1 max-w-xs">{subtitle}</p>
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
  const content = (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            className="relative z-10 w-full max-w-lg max-h-[88dvh] flex flex-col bg-(--surface) border border-(--border) border-t-2 border-t-(--accent) overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-(--border)">
              <h3
                className="text-xl font-black uppercase tracking-wider"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {title}
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xs text-(--muted) hover:text-(--text) hover:bg-white/5 cursor-pointer"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )

  if (typeof document === 'undefined') return content
  return createPortal(content, document.body)
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'primary' | 'danger'
}) {
  const topBorder = variant === 'danger' ? 'border-t-rose-500' : 'border-t-(--accent)'
  const eyebrowColor = variant === 'danger' ? 'text-rose-400' : 'text-(--accent)'

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-sm bg-(--border) p-px chamfer-tl shadow-2xl"
          >
            <div className={`bg-(--surface) chamfer-tl p-5 border-t-2 ${topBorder}`}>
              <p className={`font-mono text-[10px] font-bold uppercase tracking-[0.14em] ${eyebrowColor}`}>
                Confirm // Action
              </p>
              <h3
                className="mt-1 text-2xl font-black uppercase tracking-wider text-(--text) leading-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {title}
              </h3>
              <p className="mt-2 text-xs font-mono text-(--muted) leading-relaxed">{message}</p>
              <div className="mt-5 flex justify-end gap-2">
                <Btn variant="secondary" size="sm" onClick={onClose}>
                  {cancelLabel}
                </Btn>
                <Btn
                  variant={variant}
                  size="sm"
                  onClick={() => {
                    onConfirm()
                    onClose()
                  }}
                >
                  {confirmLabel}
                </Btn>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
