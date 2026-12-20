'use client'

import { useState } from 'react'
import { Loader2, ShieldCheck, Trophy } from 'lucide-react'
import {
  ARROW_LABELS,
  ME_ID,
  OTHER_SCOREKEEPER_NAME,
  TOTAL_TARGETS,
  archerById,
  arrowColorVar,
  type ArrowValue,
} from '@/lib/tournament'
import { useProto, type Mismatch } from '@/hooks/use-prototype'
import { ArrowSheet } from '@/components/round/arrow-sheet'
import { Scorecard } from '@/components/round/scorecard'

/**
 * Everything after the last target. The round is never "ended" by a button —
 * it ends because every required score exists, and the app moves straight into
 * settling up.
 */
export function EndOfRound() {
  const { roundPhase } = useProto()
  if (roundPhase === 'skips') return <SkipResolution />
  if (roundPhase === 'reconcile') return <Reconciliation />
  if (roundPhase === 'submitting') return <Submitting />
  return <RoundComplete />
}

/**
 * A skipped target has to be accounted for before a card can be submitted:
 * either the group came back to it, or it genuinely wasn't shot.
 */
function SkipResolution() {
  const { unresolvedSkips, resolveSkip } = useProto()
  const target = unresolvedSkips[0]

  return (
    <Centered
      eyebrow="Before you submit"
      title={`What happened at target ${target}?`}
      body="You skipped this target during the round. Tell us how it ended so your card is complete — nothing gets scored as zero by accident."
    >
      <button
        type="button"
        onClick={() => resolveSkip(target, 'return')}
        className="h-14 w-full rounded-2xl text-[15px] font-bold"
        style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
      >
        We came back and shot it
      </button>
      <button
        type="button"
        onClick={() => resolveSkip(target, 'skipped')}
        className="mt-2 h-14 w-full rounded-2xl border border-border text-[15px] font-semibold text-foreground"
      >
        It was never shot
      </button>
      {unresolvedSkips.length > 1 && (
        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          {unresolvedSkips.length - 1} more skipped target
          {unresolvedSkips.length - 1 === 1 ? '' : 's'} after this
        </p>
      )}
    </Centered>
  )
}

/**
 * The one moment the two cards meet. Both scorekeepers kept independent records
 * all round; now every arrow is compared and only genuine differences surface.
 */
function Reconciliation() {
  const {
    mismatches,
    resolvedCount,
    totalDifferences,
    settleArrow,
    myArrows,
    arrowsPerTarget,
  } = useProto()
  const [active, setActive] = useState<Mismatch | null>(null)
  const twoArrow = arrowsPerTarget === 2

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-4 pb-3 pt-5">
        <p
          className="text-[11px] font-bold uppercase tracking-wide"
          style={{ color: 'var(--gold)' }}
        >
          Comparing cards
        </p>
        <h2 className="mt-1 text-xl font-semibold leading-tight text-balance text-foreground">
          {mismatches.length} difference{mismatches.length === 1 ? '' : 's'} to settle
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
          Your card and {OTHER_SCOREKEEPER_NAME}&apos;s agree on everything else. Check
          {twoArrow ? ' these arrows ' : ' these targets '}together and pick the correct
          value.
        </p>
        <div className="mt-3 flex items-center gap-2.5">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${totalDifferences ? (resolvedCount / totalDifferences) * 100 : 100}%`,
                backgroundColor: 'var(--success)',
              }}
            />
          </div>
          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
            {resolvedCount}/{totalDifferences} agreed
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        <div className="flex flex-col gap-2">
          {mismatches.map((m) => (
            <button
              key={`${m.target}-${m.archerId}-${m.arrow}`}
              type="button"
              onClick={() => setActive(m)}
              className="rounded-2xl border bg-card px-3.5 py-3 text-left"
              style={{
                borderColor: 'color-mix(in oklch, var(--destructive) 45%, transparent)',
              }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[15px] font-semibold text-foreground">
                  {archerById(m.archerId).name}
                </span>
                <span className="font-mono text-[11px] font-medium tabular-nums text-muted-foreground">
                  Target {m.target}
                  {twoArrow ? ` · arrow ${m.arrow}` : ''}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Value label="You" value={m.mine} />
                <span className="text-[11px] font-medium text-muted-foreground">vs</span>
                <Value label={OTHER_SCOREKEEPER_NAME} value={m.other} />
              </div>
            </button>
          ))}
        </div>
      </div>

      {active && (
        <ArrowSheet
          archerId={active.archerId}
          target={active.target}
          initial={myArrows(active.archerId, active.target)}
          subtitle={
            twoArrow
              ? `Target ${active.target} · settling arrow ${active.arrow}`
              : `Target ${active.target} · settling the score`
          }
          hint={
            twoArrow
              ? `${OTHER_SCOREKEEPER_NAME} recorded ${ARROW_LABELS[active.other]} for arrow ${active.arrow}. Agree on the correct value to settle it.`
              : `${OTHER_SCOREKEEPER_NAME} recorded ${ARROW_LABELS[active.other]}. Agree on the correct value to settle it.`
          }
          onSave={(arrows) => {
            settleArrow(active.archerId, active.target, arrows, active.arrow)
            setActive(null)
          }}
          onClose={() => setActive(null)}
        />
      )}
    </div>
  )
}

function Value({ label, value }: { label: string; value: ArrowValue | null }) {
  return (
    <span className="flex items-center gap-1.5 rounded-xl bg-secondary/60 px-2.5 py-1.5">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span
        className="font-mono text-base font-bold tabular-nums"
        style={{ color: value == null ? 'var(--muted-foreground)' : arrowColorVar(value) }}
      >
        {value == null ? '—' : ARROW_LABELS[value]}
      </span>
    </span>
  )
}

function Submitting() {
  return (
    <Centered
      eyebrow="Cards agree"
      title="Submitting the group's scores"
      body="Every arrow is settled between both scorekeepers. Sending the agreed result to the tournament."
    >
      <div className="flex items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" />
        <span className="text-[13px] font-medium">Submitting…</span>
      </div>
    </Centered>
  )
}

/** The end state an archer actually cares about: it's done, and it's agreed. */
function RoundComplete() {
  const { finalTotal, groupArchers, isDnf, route, mode } = useProto()
  const [cardOpen, setCardOpen] = useState(false)

  const standings = [...groupArchers]
    .filter((a) => !isDnf(a.id))
    .sort((a, b) => finalTotal(b.id) - finalTotal(a.id))

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-4 pb-4 pt-6">
        <span
          className="flex size-14 items-center justify-center rounded-2xl"
          style={{ backgroundColor: 'color-mix(in oklch, var(--success) 18%, transparent)' }}
        >
          <Trophy className="size-7" style={{ color: 'var(--success)' }} />
        </span>
        <h2 className="mt-3 text-2xl font-semibold leading-tight text-balance text-foreground">
          Round complete
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
          All {TOTAL_TARGETS} targets are in and{' '}
          {mode === 'dual'
            ? 'both scorekeepers settled every arrow.'
            : 'your card has been submitted.'}{' '}
          Scores are locked — talk to an official if something looks wrong.
        </p>

        <div
          className="mt-4 flex items-center gap-2 rounded-2xl px-3.5 py-3"
          style={{
            backgroundColor: 'color-mix(in oklch, var(--success) 12%, transparent)',
          }}
        >
          <ShieldCheck className="size-5 shrink-0" style={{ color: 'var(--success)' }} />
          <p className="text-[12px] font-medium leading-snug text-foreground">
            Submitted and confirmed
          </p>
        </div>

        <div className="mt-5 rounded-3xl border border-border bg-card p-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            Final scores
          </p>
          <div className="mt-2.5 flex flex-col gap-1.5">
            {standings.map((a, i) => {
              const me = a.id === ME_ID
              return (
                <div
                  key={a.id}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5"
                  style={{
                    backgroundColor: me
                      ? 'color-mix(in oklch, var(--primary) 12%, transparent)'
                      : 'var(--secondary)',
                  }}
                >
                  <span className="w-4 shrink-0 font-mono text-[12px] font-bold tabular-nums text-muted-foreground">
                    {i + 1}
                  </span>
                  <span
                    className="min-w-0 flex-1 truncate text-[14px] font-semibold"
                    style={{ color: me ? 'var(--primary)' : 'var(--foreground)' }}
                  >
                    {me ? 'You' : a.name}
                  </span>
                  <span className="font-mono text-xl font-bold tabular-nums text-foreground">
                    {finalTotal(a.id)}
                  </span>
                </div>
              )
            })}
            {groupArchers.filter((a) => isDnf(a.id)).map((a) => (
              <div
                key={a.id}
                className="flex items-center gap-3 rounded-xl bg-secondary/40 px-3 py-2.5 opacity-70"
              >
                <span className="w-4 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-muted-foreground line-through">
                  {a.name}
                </span>
                <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  DNF
                </span>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCardOpen(true)}
          className="mt-3 h-12 w-full rounded-2xl border border-border text-[13px] font-semibold text-foreground"
        >
          View my full scorecard
        </button>
      </div>

      {cardOpen && (
        <Scorecard
          archerId={ME_ID}
          eyebrow="Final card"
          through={route.length}
          skippedLabel="Not shot"
          onClose={() => setCardOpen(false)}
        />
      )}
    </div>
  )
}

function Centered({
  eyebrow,
  title,
  body,
  children,
}: {
  eyebrow: string
  title: string
  body: string
  children: React.ReactNode
}) {
  return (
    <div className="flex h-full flex-col justify-center px-5">
      <p
        className="text-[11px] font-bold uppercase tracking-wide"
        style={{ color: 'var(--gold)' }}
      >
        {eyebrow}
      </p>
      <h2 className="mt-1.5 text-2xl font-semibold leading-tight text-balance text-foreground">
        {title}
      </h2>
      <p className="mt-2 text-[13px] leading-relaxed text-pretty text-muted-foreground">
        {body}
      </p>
      <div className="mt-6">{children}</div>
    </div>
  )
}
