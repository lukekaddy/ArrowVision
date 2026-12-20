'use client'

import { Wifi, WifiOff, RefreshCw, Settings2 } from 'lucide-react'
import { TOURNAMENT } from '@/lib/tournament'
import { useProto, type Connectivity } from '@/hooks/use-prototype'

const CONN: Record<
  Connectivity,
  { Icon: typeof Wifi; label: string; color: string; spin?: boolean }
> = {
  online: { Icon: Wifi, label: 'Online', color: 'var(--success)' },
  offline: { Icon: WifiOff, label: 'On device', color: 'var(--muted-foreground)' },
  waiting: { Icon: RefreshCw, label: 'Syncing', color: 'var(--gold)', spin: true },
}

/**
 * Compact tournament context shared by the Archer and Scoring screens. Progress
 * is route-based: this group started at their own target, so "completed" counts
 * how far along their route they are, never the raw target number.
 */
export function RoundHeader({ onOpenSettings }: { onOpenSettings?: () => void }) {
  const { connectivity, completedCount, remainingCount } = useProto()
  const conn = CONN[connectivity]
  const progress = (completedCount / TOURNAMENT.targets) * 100

  return (
    <header className="border-b border-border bg-card/70 px-4 pb-3 pt-4 backdrop-blur">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-[15px] font-semibold leading-tight text-foreground">
            {TOURNAMENT.name}
          </h1>
          <p className="truncate text-xs text-muted-foreground">
            {TOURNAMENT.courseName}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <div
            className="flex items-center gap-1.5 rounded-full border px-2.5 py-1"
            style={{
              color: conn.color,
              borderColor: 'color-mix(in oklch, currentColor 40%, transparent)',
            }}
          >
            <conn.Icon className={`size-3.5 ${conn.spin ? 'animate-spin' : ''}`} />
            <span className="text-[11px] font-semibold uppercase tracking-wide">
              {conn.label}
            </span>
          </div>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Group settings"
              className="flex size-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors active:bg-secondary"
            >
              <Settings2 className="size-4" />
            </button>
          )}
        </div>
      </div>

      {/* Offline is never an error state — scoring keeps working on device. */}
      {connectivity === 'offline' && (
        <p className="mt-2 rounded-lg bg-secondary/60 px-2.5 py-1.5 text-[11px] font-medium leading-snug text-muted-foreground">
          Scores are saved on this device and will sync when you reach signal.
        </p>
      )}

      <div className="mt-3 flex items-center gap-2.5">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${progress}%`, backgroundColor: 'var(--primary)' }}
          />
        </div>
        <span className="shrink-0 font-mono text-[11px] font-medium tabular-nums text-muted-foreground">
          {completedCount} done · {remainingCount} left
        </span>
      </div>
    </header>
  )
}
