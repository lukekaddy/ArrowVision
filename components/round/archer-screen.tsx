'use client'

import { Camera, ClipboardList, ChevronRight } from 'lucide-react'
import {
  ME_ID,
  SHOOTING_MODE_LABELS,
  TOTAL_TARGETS,
  archerById,
  stakeFor,
} from '@/lib/tournament'
import { useProto } from '@/hooks/use-prototype'
import { RoundHeader } from '@/components/round/round-header'
import { Scorecard } from '@/components/round/scorecard'
import { cn } from '@/lib/utils'

/**
 * The archer's own view. It answers only personal questions — where am I, is it
 * my turn, what am I scoring — and never exposes score entry. Archers who are
 * also scorekeeping get a deliberate hand-off button instead.
 */
export function ArcherScreen() {
  const proto = useProto()
  const {
    currentTarget,
    shootingOrder,
    iAmScorekeeper,
    setRoundScreen,
    routeIndex,
    scorecardOpen,
    setScorecardOpen,
  } = proto
  const stake = stakeFor(ME_ID)

  return (
    <div className="flex h-full flex-col">
      <RoundHeader />

      <div className="flex-1 overflow-y-auto px-3 pb-4 pt-3">
        {/* Target context — one compact line, not a hero. */}
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-card px-3.5 py-2.5">
          <span className="text-[13px] font-bold uppercase tracking-wide text-foreground">
            Target {currentTarget}
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: stake.color }}
              aria-hidden
            />
            <span className="text-[12px] font-medium text-muted-foreground">
              {stake.label} stake · {stake.yds} yd
            </span>
          </span>
        </div>

        {/* Shooting order only exists when the tournament actually assigns one. */}
        {shootingOrder !== 'free' && <ShootingOrderCard />}

        <MyScore onViewFull={() => setScorecardOpen(true)} />
      </div>

      <div className="border-t border-border bg-card/80 px-3 pb-4 pt-3 backdrop-blur">
        {iAmScorekeeper ? (
          <>
            <button
              type="button"
              onClick={() => setRoundScreen('scoring')}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-[15px] font-bold transition-transform active:scale-[0.99]"
              style={{
                backgroundColor: 'var(--primary)',
                color: 'var(--primary-foreground)',
              }}
            >
              <ClipboardList className="size-4" />
              Open scoring
            </button>
            <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
              You&apos;re keeping a card for this group
            </p>
          </>
        ) : null}
        <button
          type="button"
          onClick={() => setRoundScreen('camera')}
          className={cn(
            'flex w-full items-center justify-center gap-2 rounded-2xl text-[14px] font-semibold transition-transform active:scale-[0.99]',
            iAmScorekeeper ? 'mt-2 h-12 border border-border bg-card text-foreground' : 'h-14 font-bold',
          )}
          style={iAmScorekeeper ? undefined : { backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
        >
          <Camera className="size-4" />
          Live scoring with camera
        </button>
      </div>

      {scorecardOpen && (
        <Scorecard
          archerId={ME_ID}
          eyebrow="My round"
          through={routeIndex}
          onClose={() => setScorecardOpen(false)}
        />
      )}
    </div>
  )
}

/** Compact and personal: the answer is "is it me?", not a full roster readout. */
function ShootingOrderCard() {
  const { order, turnIndex, shootingOrder } = useProto()
  if (order.length === 0) return null

  const myIndex = order.indexOf(ME_ID)
  const mine =
    myIndex === turnIndex
      ? 'shooting'
      : myIndex === turnIndex + 1
        ? 'next'
        : myIndex < turnIndex
          ? 'done'
          : 'later'

  const headline =
    mine === 'shooting'
      ? "You're up"
      : mine === 'next'
        ? "You're up next"
        : mine === 'done'
          ? "You've shot this target"
          : `${archerById(order[turnIndex]).name} is shooting`

  const highlight = mine === 'shooting' || mine === 'next'

  return (
    <div
      className="mt-2.5 rounded-2xl border px-3.5 py-3"
      style={{
        borderColor: highlight
          ? 'color-mix(in oklch, var(--primary) 55%, transparent)'
          : 'var(--border)',
        backgroundColor: highlight
          ? 'color-mix(in oklch, var(--primary) 10%, transparent)'
          : 'var(--card)',
      }}
    >
      <div className="flex items-baseline justify-between gap-2">
        <p
          className="text-[15px] font-bold leading-tight"
          style={{ color: highlight ? 'var(--primary)' : 'var(--foreground)' }}
        >
          {headline}
        </p>
        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          {SHOOTING_MODE_LABELS[shootingOrder]}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-1 gap-y-1">
        {order.map((id, i) => {
          const isMe = id === ME_ID
          const isTurn = i === turnIndex
          return (
            <span key={id} className="flex items-center gap-1">
              {i > 0 && (
                <ChevronRight className="size-3 text-muted-foreground/50" aria-hidden />
              )}
              <span
                className={cn(
                  'rounded px-1.5 py-0.5 text-[11px] font-semibold',
                  isTurn && 'ring-1',
                )}
                style={{
                  color: isMe
                    ? 'var(--primary)'
                    : isTurn
                      ? 'var(--foreground)'
                      : 'var(--muted-foreground)',
                  backgroundColor: isMe
                    ? 'color-mix(in oklch, var(--primary) 16%, transparent)'
                    : 'transparent',
                }}
              >
                {isMe ? 'YOU' : archerById(id).name.split(' ')[0]}
              </span>
            </span>
          )
        })}
      </div>
    </div>
  )
}

/**
 * The dominant element: my own running score. Content-sized, so any space left
 * over below simply stays empty rather than stretching the card.
 */
function MyScore({ onViewFull }: { onViewFull: () => void }) {
  const { runningTotal, recentTargets, myArrows, currentTarget, routeIndex, targetTotal } =
    useProto()
  const total = runningTotal(ME_ID)
  const recent = recentTargets(3)
  const current = myArrows(ME_ID, currentTarget)
  const currentTotal = targetTotal(current)

  return (
    <div className="mt-3 rounded-3xl border border-border bg-card p-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            My score
          </p>
          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
            through {routeIndex} of {TOTAL_TARGETS} targets
          </p>
        </div>
        <span className="font-mono text-5xl font-bold leading-none tabular-nums text-foreground">
          {total}
        </span>
      </div>

      {/* Recent targets + the one in progress, as a continuous strip. */}
      <div className="mt-4 flex items-stretch gap-1.5">
        {recent.map((t) => {
          const val = targetTotal(myArrows(ME_ID, t))
          return (
            <div key={t} className="flex flex-1 flex-col items-center gap-1">
              <span className="font-mono text-[10px] font-medium tabular-nums text-muted-foreground">
                {t}
              </span>
              <span className="flex h-16 w-full items-center justify-center rounded-xl bg-secondary/60 font-mono text-2xl font-semibold tabular-nums text-foreground/80">
                {val ?? '–'}
              </span>
            </div>
          )
        })}

        <span className="mx-0.5 w-px self-stretch bg-border" aria-hidden />

        <div className="flex flex-[1.3] flex-col items-center gap-1">
          <span
            className="font-mono text-[10px] font-bold tabular-nums"
            style={{ color: 'var(--primary)' }}
          >
            {currentTarget}
          </span>
          <span
            className="flex h-16 w-full flex-col items-center justify-center rounded-xl border-2 font-mono tabular-nums"
            style={{
              borderColor:
                currentTotal != null
                  ? 'color-mix(in oklch, var(--success) 60%, transparent)'
                  : 'color-mix(in oklch, var(--primary) 45%, transparent)',
              backgroundColor:
                currentTotal != null
                  ? 'color-mix(in oklch, var(--success) 12%, transparent)'
                  : 'transparent',
            }}
          >
            {currentTotal != null ? (
              <>
                <span className="text-3xl font-bold leading-none text-foreground">
                  {currentTotal}
                </span>
                <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
                  recorded
                </span>
              </>
            ) : (
              <>
                <span className="text-2xl font-bold leading-none text-muted-foreground">
                  –
                </span>
                <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
                  not yet
                </span>
              </>
            )}
          </span>
        </div>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        Your scorekeeper records each target. Scores are final once the group submits at
        the end of the round.
      </p>

      <button
        type="button"
        onClick={onViewFull}
        className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-border py-3 text-[13px] font-semibold text-foreground transition-colors active:bg-secondary"
      >
        <ClipboardList className="size-4" />
        View full scorecard
      </button>
    </div>
  )
}


