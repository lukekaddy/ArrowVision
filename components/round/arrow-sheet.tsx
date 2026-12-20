'use client'

import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import {
  ARROW_LABELS,
  ARROW_VALUES,
  arrowColorVar,
  archerById,
  isComplete,
  stakeFor,
  type ArrowValue,
  type TargetArrows,
} from '@/lib/tournament'
import { useProto } from '@/hooks/use-prototype'

type ArrowSheetProps = {
  archerId: string
  target: number
  initial?: TargetArrows
  /** Caption above the archer name. Defaults to the target line. */
  subtitle?: string
  /** Extra context, e.g. the other scorekeeper's value during reconciliation. */
  hint?: string
  onSave: (arrows: TargetArrows) => void
  onClear?: () => void
  onClose: () => void
}

/** Time the chosen value stays visible before the sheet closes itself. */
const COMMIT_MS = 170

/**
 * Score entry for one archer at one target.
 *
 * The number of arrow sections comes from the tournament's format, so a
 * single-arrow shoot is one tap and a two-arrow shoot is two — there is no
 * Save or Confirm step in either case. Arrows are always captured and stored
 * individually; the target total is derived so reconciliation can compare
 * arrow by arrow.
 */
export function ArrowSheet({
  archerId,
  target,
  initial,
  subtitle,
  hint,
  onSave,
  onClear,
  onClose,
}: ArrowSheetProps) {
  const { arrowsPerTarget, maxTargetScore } = useProto()
  const single = arrowsPerTarget === 1

  const archer = archerById(archerId)
  const stake = stakeFor(archerId)

  const [a1, setA1] = useState<ArrowValue | null>(initial?.a1 ?? null)
  const [a2, setA2] = useState<ArrowValue | null>(single ? null : (initial?.a2 ?? null))
  /** Locks input during the brief confirmation flash before auto-close. */
  const [committing, setCommitting] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current)
    },
    [],
  )

  const total = isComplete({ a1, a2 }, arrowsPerTarget)
    ? a1! + (single ? 0 : a2!)
    : null

  /**
   * Recording an arrow saves as soon as the target is complete — the tap that
   * completes it IS the confirmation, which is what makes single-arrow scoring
   * a one-tap operation.
   */
  const pick = (slot: 1 | 2, value: ArrowValue) => {
    if (committing) return
    const next: TargetArrows =
      slot === 1 ? { a1: value, a2: single ? null : a2 } : { a1, a2: value }

    if (slot === 1) setA1(value)
    else setA2(value)

    if (isComplete(next, arrowsPerTarget)) {
      setCommitting(true)
      timer.current = window.setTimeout(() => onSave(next), COMMIT_MS)
    }
  }

  const prompt = single
    ? 'Tap the score to record it'
    : a1 == null
      ? 'Tap arrow 1, then arrow 2'
      : 'Tap arrow 2 to finish'

  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end">
      <button
        type="button"
        aria-label="Close score entry"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px] animate-in fade-in duration-150"
      />

      <div className="relative rounded-t-[2rem] border-t border-border bg-popover px-4 pb-6 pt-3 shadow-2xl animate-in slide-in-from-bottom duration-200">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-border" aria-hidden />

        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {subtitle ?? `Target ${target} · ${stake.label} ${stake.yds} yd`}
            </p>
            <h2 className="truncate text-2xl font-semibold leading-tight text-foreground">
              {archer.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground transition-transform active:scale-95"
          >
            <X className="size-5" />
          </button>
        </div>

        {hint && (
          <p
            className="mb-3 rounded-xl border px-3 py-2 text-[12px] font-medium leading-snug"
            style={{
              color: 'var(--gold)',
              borderColor: 'color-mix(in oklch, var(--gold) 40%, transparent)',
              backgroundColor: 'color-mix(in oklch, var(--gold) 10%, transparent)',
            }}
          >
            {hint}
          </p>
        )}

        {single ? (
          <ArrowRow label="Score" value={a1} onPick={(v) => pick(1, v)} />
        ) : (
          <>
            <ArrowRow label="Arrow 1" value={a1} onPick={(v) => pick(1, v)} />
            <ArrowRow
              label="Arrow 2"
              value={a2}
              onPick={(v) => pick(2, v)}
              className="mt-3"
            />

            {/* Derived target total — visible so the called score can be checked. */}
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-secondary/50 px-4 py-3">
              <span className="text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">
                Target total
              </span>
              <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
                {total ?? '—'}
                <span className="ml-1 text-sm font-medium text-muted-foreground">
                  / {maxTargetScore}
                </span>
              </span>
            </div>
          </>
        )}

        <p
          className="mt-3 text-center text-[12px] font-medium"
          style={{ color: committing ? 'var(--success)' : 'var(--muted-foreground)' }}
        >
          {committing ? `Recorded · ${total}` : prompt}
        </p>

        {onClear && (initial?.a1 != null || initial?.a2 != null) && (
          <button
            type="button"
            onClick={onClear}
            className="mt-2 h-12 w-full rounded-2xl bg-secondary text-sm font-semibold text-muted-foreground transition-transform active:scale-[0.99]"
          >
            Clear target
          </button>
        )}
      </div>
    </div>
  )
}

function ArrowRow({
  label,
  value,
  onPick,
  className,
}: {
  label: string
  value: ArrowValue | null
  onPick: (v: ArrowValue) => void
  className?: string
}) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[13px] font-bold uppercase tracking-wide text-foreground">
          {label}
        </span>
        {value == null && (
          <span className="text-[11px] font-medium text-muted-foreground">Required</span>
        )}
      </div>
      <div className="flex gap-2">
        {ARROW_VALUES.map((v) => {
          const active = value === v
          const color = arrowColorVar(v)
          return (
            <button
              key={v}
              type="button"
              onClick={() => onPick(v)}
              aria-label={`${label} ${ARROW_LABELS[v]}`}
              aria-pressed={active}
              className="flex h-16 flex-1 items-center justify-center rounded-2xl border-2 font-mono text-2xl font-bold transition-transform active:scale-95"
              style={{
                borderColor: active ? color : 'var(--border)',
                backgroundColor: active ? color : 'var(--card)',
                color: active ? 'var(--background)' : color,
              }}
            >
              {ARROW_LABELS[v]}
            </button>
          )
        })}
      </div>
    </div>
  )
}
