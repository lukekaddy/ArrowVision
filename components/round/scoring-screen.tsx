'use client'

import { useState } from 'react'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  SkipForward,
  UserMinus,
  UserCog,
  X,
} from 'lucide-react'
import {
  ARROW_LABELS,
  OTHER_SCOREKEEPER_NAME,
  TOTAL_TARGETS,
  archerById,
  stakeFor,
} from '@/lib/tournament'
import { useProto } from '@/hooks/use-prototype'
import { RoundHeader } from '@/components/round/round-header'
import { ArcherRow } from '@/components/round/archer-row'
import { ArrowSheet } from '@/components/round/arrow-sheet'
import { cn } from '@/lib/utils'

/**
 * The scorekeeper's screen. Its single job is capturing this device's own
 * record of every arrow. It never shows, waits for, or compares the second
 * scorekeeper's card — that happens once, at the end of the round.
 */
export function ScoringScreen() {
  const proto = useProto()
  const {
    currentTarget,
    routeIndex,
    activeArchers,
    groupArchers,
    unscored,
    scoredCount,
    canAdvance,
    advance,
    skipTarget,
    myArrows,
    setArrows,
    clearArrows,
    runningTotal,
    recentTargets,
    isDnf,
    targetTotal,
  } = proto

  const [editing, setEditing] = useState<{ archerId: string; target: number } | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [confirmSkip, setConfirmSkip] = useState(false)
  const [dnfTarget, setDnfTarget] = useState<string | null>(null)

  const recent = recentTargets(3)

  return (
    <div className="flex h-full flex-col">
      <RoundHeader onOpenSettings={() => setSettingsOpen(true)} />

      <div className="flex-1 overflow-y-auto px-3 pb-4 pt-3">
        {/* Which target the group is standing at, and how far along the route. */}
        <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-border bg-card px-3.5 py-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Now scoring
            </p>
            <p className="text-xl font-bold leading-tight text-foreground">
              Target {currentTarget}
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-[11px] font-medium tabular-nums text-muted-foreground">
              {routeIndex + 1} of {TOTAL_TARGETS} on your route
            </p>
            <p className="font-mono text-[11px] font-semibold tabular-nums text-foreground">
              {scoredCount}/{activeArchers.length} scored
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {groupArchers.map((a) => (
            <ArcherRow
              key={a.id}
              archerId={a.id}
              arrows={myArrows(a.id, currentTarget)}
              runningTotal={runningTotal(a.id)}
              recent={recent.map((t) => targetTotal(myArrows(a.id, t)))}
              dnf={isDnf(a.id)}
              onSelect={() => setEditing({ archerId: a.id, target: currentTarget })}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => setReviewOpen(true)}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-border py-3 text-[13px] font-semibold text-foreground transition-colors active:bg-secondary"
        >
          <ClipboardList className="size-4" />
          Review earlier targets
        </button>
      </div>

      {/* Footer — advancing depends only on THIS card being complete. */}
      <div className="border-t border-border bg-card/80 px-3 pb-4 pt-3 backdrop-blur">
        <p className="mb-2 text-center text-[11px] font-medium text-muted-foreground">
          {canAdvance
            ? 'Every archer scored on this target'
            : unscored.length === 1
              ? '1 archer still needs a score'
              : `${unscored.length} archers still need a score`}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setConfirmSkip(true)}
            className="flex h-14 shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-border px-3.5 text-[13px] font-semibold text-muted-foreground transition-colors active:bg-secondary"
          >
            <SkipForward className="size-4" />
            Skip
          </button>
          <button
            type="button"
            disabled={!canAdvance}
            onClick={advance}
            className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl text-[15px] font-bold transition-transform active:scale-[0.99] disabled:cursor-not-allowed"
            style={{
              backgroundColor: canAdvance ? 'var(--primary)' : 'var(--secondary)',
              color: canAdvance ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
            }}
          >
            Next target
            <ArrowRight className="size-4" />
          </button>
        </div>
      </div>

      {editing && (
        <ArrowSheet
          archerId={editing.archerId}
          target={editing.target}
          initial={myArrows(editing.archerId, editing.target)}
          onSave={(arrows) => {
            setArrows(editing.archerId, editing.target, arrows)
            setEditing(null)
          }}
          onClear={() => {
            clearArrows(editing.archerId, editing.target)
            setEditing(null)
          }}
          onClose={() => setEditing(null)}
        />
      )}

      {confirmSkip && (
        <SkipConfirm
          target={currentTarget}
          onCancel={() => setConfirmSkip(false)}
          onConfirm={() => {
            setConfirmSkip(false)
            skipTarget()
          }}
        />
      )}

      {reviewOpen && <ReviewSheet onClose={() => setReviewOpen(false)} />}

      {settingsOpen && (
        <GroupSettingsSheet
          onClose={() => setSettingsOpen(false)}
          onRequestDnf={(id) => {
            setSettingsOpen(false)
            setDnfTarget(id)
          }}
        />
      )}

      {dnfTarget && (
        <DnfConfirm
          archerId={dnfTarget}
          onCancel={() => setDnfTarget(null)}
          onConfirm={() => {
            proto.markDnf(dnfTarget)
            setDnfTarget(null)
          }}
        />
      )}
    </div>
  )
}

/** Skipping is explicit and reversible — it never writes zeroes. */
function SkipConfirm({
  target,
  onCancel,
  onConfirm,
}: {
  target: number
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <Overlay onClose={onCancel}>
      <h3 className="text-lg font-semibold text-foreground">Skip target {target}?</h3>
      <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
        Use this when a target is backed up. No scores are recorded and nothing is set to
        zero. Before you can submit your card at the end of the round, you&apos;ll be asked
        whether the group came back to it.
      </p>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-12 flex-1 rounded-xl bg-secondary text-sm font-semibold text-secondary-foreground"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="h-12 flex-1 rounded-xl text-sm font-bold"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
        >
          Skip target
        </button>
      </div>
    </Overlay>
  )
}

/** Withdrawal stops future scores without back-filling zeroes. */
function DnfConfirm({
  archerId,
  onCancel,
  onConfirm,
}: {
  archerId: string
  onCancel: () => void
  onConfirm: () => void
}) {
  const { currentTarget } = useProto()
  const archer = archerById(archerId)
  return (
    <Overlay onClose={onCancel}>
      <h3 className="text-lg font-semibold text-balance text-foreground">
        Mark {archer.name} as withdrawn?
      </h3>
      <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
        Their scores up to target {currentTarget} stay exactly as recorded. They won&apos;t
        be asked for on any further target, and nothing is scored as zero.
      </p>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-12 flex-1 rounded-xl bg-secondary text-sm font-semibold text-secondary-foreground"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="h-12 flex-1 rounded-xl text-sm font-bold"
          style={{
            backgroundColor: 'var(--destructive)',
            color: 'var(--destructive-foreground)',
          }}
        >
          Withdraw
        </button>
      </div>
    </Overlay>
  )
}

/**
 * Earlier targets stay editable all round — a correction is a normal event, not
 * an exception, so it needs no unlock ceremony before the round ends.
 */
function ReviewSheet({ onClose }: { onClose: () => void }) {
  const {
    route,
    routeIndex,
    myArrows,
    setArrows,
    groupArchers,
    wasShooting,
    skipped,
    targetTotal,
    arrowsPerTarget,
  } = useProto()
  const [cursor, setCursor] = useState(Math.max(0, routeIndex - 1))
  const [editing, setEditing] = useState<string | null>(null)

  const target = route[cursor]
  const isSkipped = skipped.includes(target)

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-background">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Review · edit anytime
          </p>
          <h2 className="text-lg font-semibold text-foreground">Target {target}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close review"
          className="flex size-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <button
          type="button"
          disabled={cursor === 0}
          onClick={() => setCursor((c) => Math.max(0, c - 1))}
          className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-[13px] font-semibold text-foreground disabled:opacity-30"
        >
          <ChevronLeft className="size-4" />
          Earlier
        </button>
        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
          {cursor + 1} / {routeIndex}
        </span>
        <button
          type="button"
          disabled={cursor >= routeIndex - 1}
          onClick={() => setCursor((c) => Math.min(routeIndex - 1, c + 1))}
          className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-[13px] font-semibold text-foreground disabled:opacity-30"
        >
          Later
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {isSkipped ? (
          <p className="rounded-2xl border border-dashed border-border px-4 py-6 text-center text-[13px] text-muted-foreground">
            This target was skipped. You&apos;ll be asked how to handle it before
            submitting your card.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {groupArchers
              .filter((a) => wasShooting(a.id, target))
              .map((a) => {
                const arrows = myArrows(a.id, target)
                const total = targetTotal(arrows)
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setEditing(a.id)}
                    className="flex items-center gap-3 rounded-2xl border border-border bg-card px-3 py-3 text-left"
                  >
                    <span
                      className="h-9 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: stakeFor(a.id).color }}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-foreground">
                      {a.name}
                    </span>
                    <span className="flex items-center gap-1.5">
                      {total != null ? (
                        <>
                          {/* The arrow breakdown is only meaningful when the
                              format shoots more than one. */}
                          {arrowsPerTarget === 2 && (
                            <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                              {ARROW_LABELS[arrows!.a1!]}+{ARROW_LABELS[arrows!.a2!]}
                            </span>
                          )}
                          <span className="font-mono text-lg font-bold tabular-nums text-foreground">
                            {total}
                          </span>
                        </>
                      ) : (
                        <span className="font-mono text-sm text-muted-foreground">–</span>
                      )}
                    </span>
                  </button>
                )
              })}
          </div>
        )}
      </div>

      {editing && (
        <ArrowSheet
          archerId={editing}
          target={target}
          initial={myArrows(editing, target)}
          subtitle={`Target ${target} · correction`}
          onSave={(arrows) => {
            setArrows(editing, target, arrows)
            setEditing(null)
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

/** Scorekeeper transfer + withdrawal live together as group administration. */
function GroupSettingsSheet({
  onClose,
  onRequestDnf,
}: {
  onClose: () => void
  onRequestDnf: (id: string) => void
}) {
  const {
    scorekeeperIds,
    activeArchers,
    groupArchers,
    isDnf,
    initiateTransfer,
    pendingTransferId,
    acceptTransfer,
    declineTransfer,
  } = useProto()
  const [picking, setPicking] = useState(false)

  if (pendingTransferId) {
    const to = archerById(pendingTransferId)
    return (
      <Overlay onClose={declineTransfer}>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          On {to.name}&apos;s phone
        </p>
        <h3 className="mt-2 text-lg font-semibold text-balance text-foreground">
          You&apos;ve been asked to take over scorekeeping
        </h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
          Every score already recorded carries over untouched, and the group stays on the
          same target.
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={declineTransfer}
            className="h-12 flex-1 rounded-xl bg-secondary text-sm font-semibold text-secondary-foreground"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => {
              acceptTransfer()
              onClose()
            }}
            className="h-12 flex-1 rounded-xl text-sm font-bold"
            style={{
              backgroundColor: 'var(--primary)',
              color: 'var(--primary-foreground)',
            }}
          >
            Accept
          </button>
        </div>
      </Overlay>
    )
  }

  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end">
      <button
        type="button"
        aria-label="Close group settings"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
      />
      <div className="relative max-h-[85%] overflow-y-auto rounded-t-[2rem] border-t border-border bg-popover px-4 pb-6 pt-3">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-border" aria-hidden />

        <h2 className="text-lg font-semibold text-foreground">Group settings</h2>

        <p className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Scorekeepers
        </p>
        <div className="mt-1.5 flex flex-col gap-1.5">
          {scorekeeperIds.map((id) => (
            <div
              key={id}
              className="flex items-center justify-between rounded-xl bg-secondary/50 px-3 py-2.5"
            >
              <span className="text-[14px] font-semibold text-foreground">
                {archerById(id).name}
              </span>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                Scoring
              </span>
            </div>
          ))}
        </div>

        {picking ? (
          <>
            <p className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Hand off to
            </p>
            <div className="mt-1.5 flex flex-col gap-1.5">
              {activeArchers
                .filter((a) => !scorekeeperIds.includes(a.id))
                .map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => initiateTransfer(a.id)}
                    className="flex items-center justify-between rounded-xl border border-border px-3 py-3 text-left"
                  >
                    <span className="text-[14px] font-semibold text-foreground">
                      {a.name}
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </button>
                ))}
            </div>
            <button
              type="button"
              onClick={() => setPicking(false)}
              className="mt-2 h-11 w-full rounded-xl bg-secondary text-[13px] font-semibold text-muted-foreground"
            >
              Back
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-border text-[13px] font-semibold text-foreground"
          >
            <UserCog className="size-4" />
            Transfer my scorekeeping
          </button>
        )}

        <p className="mt-5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Archers
        </p>
        <div className="mt-1.5 flex flex-col gap-1.5">
          {groupArchers.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5"
            >
              <span
                className={cn(
                  'text-[14px] font-semibold',
                  isDnf(a.id)
                    ? 'text-muted-foreground line-through'
                    : 'text-foreground',
                )}
              >
                {a.name}
              </span>
              {isDnf(a.id) ? (
                <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  DNF
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onRequestDnf(a.id)}
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-semibold"
                  style={{ color: 'var(--destructive)' }}
                >
                  <UserMinus className="size-3.5" />
                  Withdraw
                </button>
              )}
            </div>
          ))}
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
          {OTHER_SCOREKEEPER_NAME} is keeping a second card for this group. You&apos;ll
          compare cards together once the round ends — nothing to check right now.
        </p>
      </div>
    </div>
  )
}

function Overlay({
  children,
  onClose,
}: {
  children: React.ReactNode
  onClose: () => void
}) {
  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center p-5">
      <button
        type="button"
        aria-label="Dismiss"
        onClick={onClose}
        className="absolute inset-0 bg-black/75 backdrop-blur-[2px]"
      />
      <div className="relative w-full rounded-3xl border border-border bg-popover p-5 shadow-2xl">
        {children}
      </div>
    </div>
  )
}
