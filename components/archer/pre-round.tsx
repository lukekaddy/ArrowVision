'use client'

import { useState } from 'react'
import { ArrowRight, Check, ChevronRight, QrCode, Users } from 'lucide-react'
import {
  ARCHERS,
  GROUP,
  ME_ID,
  SHOOTING_MODE_LABELS,
  TOTAL_TARGETS,
  archerById,
  divisionById,
  stakeFor,
} from '@/lib/tournament'
import { useProto } from '@/hooks/use-prototype'
import { ArcherHome } from '@/components/archer/archer-home'
import { FindTournaments } from '@/components/archer/find-tournaments'
import { TournamentDetail } from '@/components/archer/tournament-detail'
import { RegisterFlow } from '@/components/archer/register-flow'
import { LeaderboardScreen } from '@/components/archer/leaderboard-screen'
import { PrimaryButton, Screen } from '@/components/screen'

/** The archer's path from "I found this shoot" to "we're standing at target 17". */
export function PreRound() {
  const { archerStage } = useProto()
  if (archerStage === 'find') return <FindTournaments />
  if (archerStage === 'tournament') return <TournamentDetail />
  if (archerStage === 'register') return <RegisterFlow />
  if (archerStage === 'leaderboard') return <LeaderboardScreen />
  if (archerStage === 'home') return <ArcherHome />
  if (archerStage === 'group') return <GroupSetup />
  return <Lobby />
}

/** Create or join — the two ways a group comes together on the range. */
function GroupSetup() {
  const { setArcherStage, setGroupFormed } = useProto()
  const [mode, setMode] = useState<'choose' | 'create' | 'join'>('choose')

  if (mode === 'choose') {
    return (
      <Screen>
        <h1 className="text-2xl font-semibold leading-tight text-balance text-foreground">
          Set up your group
        </h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
          Groups of four shoot together and keep each other&apos;s scores.
        </p>
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => setMode('create')}
            className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-4 text-left"
          >
            <Users className="size-5 shrink-0" style={{ color: 'var(--primary)' }} />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-foreground">
                Create a group
              </span>
              <span className="block text-[12px] text-muted-foreground">
                Get a code for others to join
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </button>
          <button
            type="button"
            onClick={() => setMode('join')}
            className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-4 text-left"
          >
            <QrCode className="size-5 shrink-0" style={{ color: 'var(--primary)' }} />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-foreground">
                Join a group
              </span>
              <span className="block text-[12px] text-muted-foreground">
                Enter the code you were given
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </div>
      </Screen>
    )
  }

  return (
    <Screen
      footer={
        <PrimaryButton
          onClick={() => {
            setGroupFormed(true)
            setArcherStage('lobby')
          }}
        >
          {mode === 'create' ? 'Open group lobby' : 'Join group'}
        </PrimaryButton>
      }
    >
      <button
        type="button"
        onClick={() => setMode('choose')}
        className="text-[12px] font-semibold text-muted-foreground"
      >
        Back
      </button>
      <h1 className="mt-2 text-2xl font-semibold leading-tight text-balance text-foreground">
        {mode === 'create' ? 'Your group code' : 'Enter group code'}
      </h1>
      <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
        {mode === 'create'
          ? 'Share this with the archers shooting with you.'
          : 'Ask whoever created the group for the four-character code.'}
      </p>

      <div className="mt-5 rounded-3xl border border-border bg-card p-6 text-center">
        <p className="font-mono text-4xl font-bold tracking-[0.3em] text-foreground">
          {GROUP.code}
        </p>
        <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {mode === 'create' ? 'Group code' : 'Code accepted'}
        </p>
      </div>
    </Screen>
  )
}

/**
 * The last screen before shooting. It settles the three things that are
 * genuinely ambiguous on the line: who scores, what order, where we start.
 */
function Lobby() {
  const {
    scorekeeperIds,
    setScorekeeperIds,
    mode,
    setMode,
    shootingOrder,
    startTarget,
    setArcherStage,
    orderLocked,
  } = useProto()

  const toggle = (id: string) => {
    setScorekeeperIds((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id)
      const limit = mode === 'dual' ? 2 : 1
      const next = [...prev, id]
      return next.slice(Math.max(0, next.length - limit))
    })
  }

  const ready = scorekeeperIds.length === (mode === 'dual' ? 2 : 1)

  return (
    <Screen
      footer={
        <>
          <PrimaryButton onClick={() => setArcherStage('round')}>
            Start at target {startTarget}
            <ArrowRight className="size-4" />
          </PrimaryButton>
          {!ready && (
            <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
              Pick {mode === 'dual' ? 'two scorekeepers' : 'a scorekeeper'} to begin
            </p>
          )}
        </>
      }
    >
      <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
        Group {GROUP.code}
      </p>
      <h1 className="mt-1.5 text-2xl font-semibold leading-tight text-balance text-foreground">
        Ready to shoot
      </h1>

      <div className="mt-4 rounded-3xl border border-border bg-card p-4">
        <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          Who&apos;s keeping score
        </p>
        <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
          {mode === 'dual'
            ? 'Two cards are kept independently and compared at the end of the round.'
            : 'One card is kept for the group.'}
        </p>

        <div className="mt-2.5 flex gap-1.5">
          {(['dual', 'single'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m)
                setScorekeeperIds((prev) => (m === 'single' ? prev.slice(0, 1) : prev))
              }}
              aria-pressed={mode === m}
              className="flex-1 rounded-xl py-2 text-[12px] font-semibold transition-colors"
              style={{
                backgroundColor: mode === m ? 'var(--primary)' : 'var(--secondary)',
                color: mode === m ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
              }}
            >
              {m === 'dual' ? 'Two scorekeepers' : 'One scorekeeper'}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-col gap-1.5">
          {ARCHERS.map((a) => {
            const on = scorekeeperIds.includes(a.id)
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => toggle(a.id)}
                aria-pressed={on}
                className="flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left"
                style={{
                  borderColor: on ? 'var(--primary)' : 'var(--border)',
                  backgroundColor: on
                    ? 'color-mix(in oklch, var(--primary) 10%, transparent)'
                    : 'transparent',
                }}
              >
                <span
                  className="h-8 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: stakeFor(a.id).color }}
                  aria-hidden
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold text-foreground">
                    {a.id === ME_ID ? `${a.name} (you)` : a.name}
                  </span>
                  <span className="block text-[11px] text-muted-foreground">
                    {divisionById(a.divisionId).name}
                  </span>
                </span>
                {on && (
                  <span
                    className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                    style={{
                      backgroundColor: 'var(--primary)',
                      color: 'var(--primary-foreground)',
                    }}
                  >
                    Scoring
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-3 flex gap-2.5">
        <div className="flex-1 rounded-2xl border border-border bg-card p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
            Shooting order
          </p>
          <p className="mt-1 text-[14px] font-semibold text-foreground">
            {SHOOTING_MODE_LABELS[shootingOrder]}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {orderLocked ? 'Set by the host' : 'Your group decides'}
          </p>
        </div>
        <div className="flex-1 rounded-2xl border border-border bg-card p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
            Starting target
          </p>
          <p className="mt-1 font-mono text-[14px] font-semibold text-foreground">
            {startTarget}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            then {TOTAL_TARGETS - 1} more
          </p>
        </div>
      </div>
    </Screen>
  )
}
