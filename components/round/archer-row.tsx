'use client'

import { Check } from 'lucide-react'
import { archerById, stakeFor, type TargetArrows } from '@/lib/tournament'
import { useProto } from '@/hooks/use-prototype'
import { cn } from '@/lib/utils'

type ArcherRowProps = {
  archerId: string
  /** This scorekeeper's entry for the target in progress. */
  arrows?: TargetArrows
  /** Running total from this scorekeeper's own card. */
  runningTotal: number
  /** Last few target totals, oldest → newest. */
  recent: (number | null)[]
  dnf?: boolean
  onSelect: () => void
}

/**
 * One archer on the scorekeeper's capture list.
 *
 * The row answers a single question at a glance: WHO STILL NEEDS A SCORE? Rows
 * already scored on this target recede so the unscored ones stand out. There is
 * deliberately no indication of what the other scorekeeper recorded — the two
 * cards stay independent until the round ends.
 */
export function ArcherRow({
  archerId,
  arrows,
  runningTotal,
  recent,
  dnf,
  onSelect,
}: ArcherRowProps) {
  const { arrowsPerTarget, targetTotal } = useProto()
  const archer = archerById(archerId)
  const stake = stakeFor(archerId)
  const total = targetTotal(arrows)
  const scored = total != null

  if (dnf) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card/30 px-3 py-3 opacity-60">
        <span className="h-9 w-1 shrink-0 rounded-full bg-border" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-muted-foreground line-through">
            {archer.name}
          </p>
          <p className="text-[11px] font-medium text-muted-foreground">
            Withdrawn · scores kept through target {'\u2014'} no further scores needed
          </p>
        </div>
        <span className="shrink-0 rounded-lg bg-secondary px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          DNF
        </span>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-3 rounded-2xl border px-3 py-3 text-left transition-all active:scale-[0.99]',
        scored
          ? 'border-border/60 bg-card/40 opacity-70'
          : 'border-border bg-card shadow-sm',
      )}
    >
      <span
        className="h-11 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: stake.color }}
        aria-hidden
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p
            className={cn(
              'truncate font-semibold',
              scored ? 'text-[15px] text-muted-foreground' : 'text-[16px] text-foreground',
            )}
          >
            {archer.name}
          </p>
          <span className="shrink-0 font-mono text-[13px] font-bold tabular-nums text-muted-foreground">
            {runningTotal}
          </span>
        </div>

        <div className="mt-0.5 flex items-center gap-2">
          <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
            {stake.label} · {stake.yds} yd
          </span>
          <span className="flex items-center gap-1" aria-label="Recent target totals">
            {recent.map((r, i) => (
              <span
                key={i}
                className="rounded bg-secondary/70 px-1.5 py-px font-mono text-[10px] font-semibold tabular-nums text-muted-foreground"
              >
                {r ?? '–'}
              </span>
            ))}
          </span>
        </div>
      </div>

      {/* Current target cell — the TARGET TOTAL only, in either format. The
          individual arrows are one tap away in the entry sheet. */}
      {scored ? (
        <span className="flex shrink-0 items-center gap-2">
          <span className="font-mono text-2xl font-bold leading-none tabular-nums text-foreground">
            {total}
          </span>
          <span
            className="flex size-5 items-center justify-center rounded-full"
            style={{ backgroundColor: 'var(--success)' }}
          >
            <Check className="size-3.5" style={{ color: 'var(--background)' }} />
          </span>
        </span>
      ) : (
        <span className="flex h-12 w-[76px] shrink-0 flex-col items-center justify-center rounded-xl border-2 border-dashed border-border">
          <span className="font-mono text-sm font-bold text-muted-foreground">–</span>
          <span className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
            {arrowsPerTarget === 1 ? '1 arrow' : '2 arrows'}
          </span>
        </span>
      )}
    </button>
  )
}
