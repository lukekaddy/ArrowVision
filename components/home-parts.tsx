import type { ReactNode } from 'react'

/** Shared pieces of the archer and host homes, so both read the same way. */
export function HomeSection({
  title,
  count,
  action,
  children,
}: {
  title: string
  count?: number
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="mt-6" aria-label={title}>
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <h2 className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wide text-muted-foreground">
          {title}
          {count != null && (
            <span className="rounded-full bg-secondary px-1.5 py-px font-mono text-[10px] text-muted-foreground">
              {count}
            </span>
          )}
        </h2>
        {action}
      </div>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  )
}

export function LivePill({ label = 'Live' }: { label?: string }) {
  return (
    <span
      className="flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
      style={{
        color: 'var(--gold)',
        backgroundColor: 'color-mix(in oklch, var(--gold) 16%, transparent)',
      }}
    >
      <span className="relative flex size-1.5">
        <span
          className="absolute inline-flex size-full animate-ping rounded-full opacity-75"
          style={{ backgroundColor: 'var(--gold)' }}
        />
        <span
          className="relative inline-flex size-1.5 rounded-full"
          style={{ backgroundColor: 'var(--gold)' }}
        />
      </span>
      Live · {label}
    </span>
  )
}

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}
