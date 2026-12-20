import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Scrolling body with an optional pinned footer — the phone screen skeleton. */
export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-4 pb-4 pt-6">{children}</div>
      {footer && (
        <div className="border-t border-border bg-card/80 px-3 pb-4 pt-3 backdrop-blur">
          {footer}
        </div>
      )}
    </div>
  )
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  className,
}: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-[15px] font-bold transition-transform active:scale-[0.99] disabled:opacity-40',
        className,
      )}
      style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
    >
      {children}
    </button>
  )
}

export function SecondaryButton({
  children,
  onClick,
  className,
}: {
  children: ReactNode
  onClick: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card text-[14px] font-semibold text-foreground transition-transform active:scale-[0.99]',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function BackHeader({
  eyebrow,
  title,
  onBack,
  right,
}: {
  eyebrow?: string
  title: string
  onBack: () => void
  right?: ReactNode
}) {
  return (
    <header className="flex items-center gap-2.5 border-b border-border px-4 pb-3 pt-5">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
      >
        <ArrowLeft className="size-4" />
      </button>
      <div className="min-w-0 flex-1">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {eyebrow}
          </p>
        )}
        <h1 className="truncate text-[17px] font-semibold leading-tight text-foreground">
          {title}
        </h1>
      </div>
      {right}
    </header>
  )
}

export function Chip({
  active,
  onClick,
  children,
  className,
}: {
  active?: boolean
  onClick?: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors',
        className,
      )}
      style={{
        borderColor: active ? 'var(--primary)' : 'var(--border)',
        backgroundColor: active
          ? 'color-mix(in oklch, var(--primary) 14%, transparent)'
          : 'var(--card)',
        color: active ? 'var(--primary)' : 'var(--muted-foreground)',
      }}
    >
      {children}
    </button>
  )
}
