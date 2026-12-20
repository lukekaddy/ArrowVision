'use client'

import { Play, X } from 'lucide-react'
import { ARROW_LABELS, arrowColorVar, type ArrowValue } from '@/lib/tournament'
import { useProto } from '@/hooks/use-prototype'
import { cn } from '@/lib/utils'

type ScorecardProps = {
  archerId: string
  eyebrow: string
  /** How far down the route to show — the round so far, or all of it. */
  through: number
  /** Wording for a target the group never shot. */
  skippedLabel?: string
  onClose: () => void
}

/**
 * The full, read-only card for one archer, in the order they actually shot it.
 *
 * This is the ONE place individual arrow values belong: the compact strips
 * elsewhere stay totals-only, so the detail has somewhere to live without
 * crowding the round. Columns follow the tournament's format.
 */
export function Scorecard({
  archerId,
  eyebrow,
  through,
  skippedLabel = 'Skipped',
  onClose,
}: ScorecardProps) {
  const { route, myArrows, skipped, targetTotal, arrowsPerTarget, maxTargetScore } =
    useProto()
  const twoArrow = arrowsPerTarget === 2
  const rows = route.slice(0, through)

  // Running total accumulates down the route, so a mid-round card reads the
  // same way as the final one.
  let running = 0
  const withRunning = rows.map((target) => {
    const arrows = myArrows(archerId, target)
    const total = targetTotal(arrows)
    running += total ?? 0
    return { target, arrows, total, running }
  })

  const grid = twoArrow
    ? 'grid grid-cols-[1.5rem_3.75rem_3.75rem_1fr_3rem] items-center gap-1.5'
    : 'grid grid-cols-[1.75rem_1fr_3.25rem] items-center gap-2'

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-background">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {eyebrow}
          </p>
          <h2 className="text-lg font-semibold text-foreground">
            {running}{' '}
            <span className="text-sm font-medium text-muted-foreground">
              through {rows.length}
            </span>
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close scorecard"
          className="flex size-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
        >
          <X className="size-5" />
        </button>
      </div>

      {/* Column headers — the only cue needed to read either format. */}
      <div
        className={cn(
          grid,
          'border-b border-border px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground',
        )}
      >
        <span>Tgt</span>
        {twoArrow && <span className="text-center">A1</span>}
        {twoArrow && <span className="text-center">A2</span>}
        <span className={twoArrow ? 'text-right' : ''}>
          {twoArrow ? 'Target' : 'Score'}
        </span>
        <span className="text-right">Total</span>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2">
        <div className="flex flex-col">
          {withRunning.map(({ target, arrows, total, running: cum }) => {
            const wasSkipped = skipped.includes(target)
            return (
              <div
                key={target}
                className={cn(grid, 'border-b border-border/50 py-2.5 last:border-b-0')}
              >
                <span className="font-mono text-[12px] font-semibold tabular-nums text-muted-foreground">
                  {target}
                </span>

                {wasSkipped ? (
                  <span
                    className="text-[12px] font-medium text-muted-foreground"
                    style={{ gridColumn: twoArrow ? 'span 3' : 'span 1' }}
                  >
                    {skippedLabel}
                  </span>
                ) : (
                  <>
                    {twoArrow && <ShotCell archerId={archerId} target={target} arrow={1} />}
                    {twoArrow && <ShotCell archerId={archerId} target={target} arrow={2} />}
                    {twoArrow ? (
                      <span className="text-right font-mono text-[15px] font-bold tabular-nums text-foreground">
                        {total ?? '—'}
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <ShotCell archerId={archerId} target={target} arrow={1} />
                        <span className="text-[10px] font-medium text-muted-foreground">
                          /{maxTargetScore}
                        </span>
                      </span>
                    )}
                  </>
                )}

                <span className="text-right font-mono text-[13px] font-semibold tabular-nums text-muted-foreground">
                  {cum}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <p className="border-t border-border px-4 py-2 text-center text-[11px] text-muted-foreground">
        Tap any score to replay the shot ·{' '}
        <span className="font-bold" style={{ color: 'var(--gold)' }}>M</span> mulligan used
      </p>
    </div>
  )
}

/**
 * One scored arrow. Tapping it replays the shot — the card is the index into
 * every clip. Misses read as such, and a mulligan leaves a badge behind.
 */
function ShotCell({ archerId, target, arrow }: { archerId: string; target: number; arrow: 1 | 2 }) {
  const { shotFor, openReplay } = useProto()
  const shot = shotFor(archerId, target, arrow)

  if (!shot) {
    return <span className="text-center font-mono text-[12px] text-muted-foreground">—</span>
  }

  const value = shot.finalScore as ArrowValue
  const color = shot.missed ? 'var(--destructive)' : arrowColorVar(value)
  return (
    <button
      type="button"
      onClick={() => openReplay(shot)}
      aria-label={`Replay target ${target}${shot.missed ? ', missed' : `, score ${shot.finalScore}`}${shot.mulligan ? ', mulligan used' : ''}`}
      className="relative flex items-center justify-center gap-1 rounded py-0.5 pl-1 pr-1.5 font-mono text-[12px] font-bold transition-opacity hover:opacity-80"
      style={{ color, backgroundColor: `color-mix(in oklch, ${color} 16%, transparent)` }}
    >
      <Play className="size-2.5 shrink-0 fill-current" aria-hidden />
      {shot.missed ? 'Miss' : ARROW_LABELS[value]}
      {shot.mulligan && (
        <span
          className="absolute -right-1 -top-1.5 rounded-full px-1 text-[8px] font-bold leading-[13px]"
          style={{ backgroundColor: 'var(--gold)', color: 'var(--background)' }}
          title="Mulligan used"
        >
          M
        </span>
      )}
    </button>
  )
}
