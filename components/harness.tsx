'use client'

import { RotateCcw } from 'lucide-react'
import {
  ARCHERS,
  MISMATCH_SEEDS,
  SHOOTING_MODE_LABELS,
  TOTAL_TARGETS,
  TOURNAMENT,
  type ShootingOrderMode,
} from '@/lib/tournament'
import {
  DESKTOP_HOST_STAGES,
  useProto,
  type AccountType,
  type Connectivity,
  type MyPosition,
  type Role,
  type ScreenId,
} from '@/hooks/use-prototype'
import { PhoneFrame } from '@/components/phone-frame'
import { AuthFlow } from '@/components/auth/auth-flow'
import { HostFlow } from '@/components/host/host-flow'
import { DesktopFrame } from '@/components/host/desktop/desktop-frame'
import { CreateWizard } from '@/components/host/desktop/create-wizard'
import { Registrations } from '@/components/host/desktop/registrations'
import { LiveControl } from '@/components/host/desktop/live-control'
import { Results } from '@/components/host/desktop/results'
import { ReplayOverlay } from '@/components/av/replay-player'
import { PreRound } from '@/components/archer/pre-round'
import { RoundShell } from '@/components/round/round-shell'
import { cn } from '@/lib/utils'

/**
 * The field-test rig. Every state a tester needs to reach is one click away,
 * because the alternative is hand-scoring 42 targets to see the end of a round.
 */
export function Harness() {
  const proto = useProto()
  const { role, archerStage, authStage, hostStage } = proto
  const desktop =
    authStage === 'signedIn' && role === 'host' && DESKTOP_HOST_STAGES.includes(hostStage)

  return (
    <main className="min-h-screen bg-background px-4 py-6 lg:px-8">
      <div
        className={cn(
          'mx-auto flex flex-col gap-6 lg:flex-row lg:items-start',
          desktop ? 'max-w-[1500px]' : 'max-w-6xl',
        )}
      >
        {desktop ? (
          <DesktopFrame>
            {hostStage === 'create' && <CreateWizard />}
            {hostStage === 'registrations' && <Registrations />}
            {hostStage === 'live' && <LiveControl />}
            {hostStage === 'results' && <Results />}
          </DesktopFrame>
        ) : (
          <div className="flex justify-center lg:shrink-0 lg:justify-start">
            <PhoneFrame>
              {authStage !== 'signedIn' ? (
                <AuthFlow />
              ) : role === 'host' ? (
                <HostFlow />
              ) : archerStage === 'round' ? (
                <RoundShell />
              ) : (
                <PreRound />
              )}
              <ReplayOverlay variant="phone" />
            </PhoneFrame>
          </div>
        )}

        <div className={cn('lg:sticky lg:top-6', desktop ? 'lg:w-[360px] lg:shrink-0' : 'lg:flex-1')}>
          <Controls />
        </div>
      </div>
    </main>
  )
}

function Controls() {
  const p = useProto()

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p
              className="text-[11px] font-bold uppercase tracking-wide"
              style={{ color: 'var(--gold)' }}
            >
              Field test prototype
            </p>
            <h1 className="mt-1 text-2xl font-semibold leading-tight text-foreground">
              {TOURNAMENT.name}
            </h1>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {TOURNAMENT.targets} targets · {p.arrowsPerTarget}{' '}
              {p.arrowsPerTarget === 1 ? 'arrow' : 'arrows'} per target · max{' '}
              {p.maxTargetScore}
            </p>
          </div>
          <button
            type="button"
            onClick={p.fullReset}
            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-[12px] font-semibold text-muted-foreground transition-colors hover:bg-secondary"
          >
            <RotateCcw className="size-3.5" />
            Reset
          </button>
        </div>
      </div>

      <ScreenMap />

      {p.authStage !== 'signedIn' && (
        <Group label="Account scenario">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            How they arrived
          </p>
          <Segmented<'direct' | 'invite'>
            value={p.viaInvite ? 'invite' : 'direct'}
            onChange={(v) => p.setViaInvite(v === 'invite')}
            options={[
              { id: 'direct', label: 'Opened the app' },
              { id: 'invite', label: 'Tournament link' },
            ]}
          />
          <p className="mb-1.5 mt-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Account that logs in
          </p>
          <Segmented<AccountType>
            value={p.accountType}
            onChange={p.setAccountType}
            options={[
              { id: 'archer', label: 'Archer' },
              { id: 'host', label: 'Host' },
            ]}
          />
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
            Log in never asks for a role — the account decides where it lands. A
            tournament link skips the role question and goes straight to registration.
          </p>
        </Group>
      )}

      {p.authStage === 'signedIn' && p.role !== 'host' && (
        <>
          <Group label="Who is holding the phone">
            <Segmented<Role>
              value={p.role}
              onChange={p.setRole}
              options={[
                { id: 'archer', label: 'Archer' },
                { id: 'scorekeeper', label: 'Archer + scorekeeper' },
              ]}
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
              {p.role === 'scorekeeper'
                ? 'Keeps one of two independent cards. Can switch between their own round and the scorecard.'
                : 'Sees only their own round. No score entry.'}
            </p>
          </Group>

          <Group label="Jump to a point in the round">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['pre', 'Lobby'],
                  ['first', 'First target'],
                  ['mid', 'Mid round'],
                  ['last', 'Last target'],
                  ['reconcile', 'Comparing cards'],
                  ['complete', 'Round complete'],
                ] as const
              ).map(([id, label]) => (
                <Chip key={id} onClick={() => p.goToRoundState(id)}>
                  {label}
                </Chip>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
              Earlier targets are filled in automatically so the end of a round is
              reachable without scoring all {TOTAL_TARGETS}.
            </p>
          </Group>

          <Group label={`Route · target ${p.currentTarget} of ${TOTAL_TARGETS}`}>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => p.setRouteIndex(Math.max(0, p.routeIndex - 1))}
                className="h-9 flex-1 rounded-xl border border-border text-[12px] font-semibold text-foreground hover:bg-secondary"
              >
                Back a target
              </button>
              <button
                type="button"
                onClick={() =>
                  p.setRouteIndex(Math.min(TOTAL_TARGETS, p.routeIndex + 1))
                }
                className="h-9 flex-1 rounded-xl border border-border text-[12px] font-semibold text-foreground hover:bg-secondary"
              >
                Forward a target
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Group starts at target {p.startTarget} · {p.completedCount} done,{' '}
              {p.remainingCount} left
            </p>
          </Group>

          <Group label="Connection">
            <Segmented<Connectivity>
              value={p.connectivity}
              onChange={p.setConnectivity}
              options={[
                { id: 'online', label: 'Online' },
                { id: 'offline', label: 'No signal' },
                { id: 'waiting', label: 'Syncing' },
              ]}
            />
          </Group>

          <Group label="Shooting order">
            <Segmented<ShootingOrderMode>
              value={p.shootingOrder}
              onChange={p.setShootingOrder}
              options={(
                ['free', 'fixed', 'random', 'highest'] as ShootingOrderMode[]
              ).map((id) => ({ id, label: SHOOTING_MODE_LABELS[id] }))}
              wrap
            />
            {p.shootingOrder !== 'free' && (
              <div className="mt-2">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  My position
                </p>
                <Segmented<MyPosition>
                  value={p.myPosition}
                  onChange={p.setMyPosition}
                  options={[
                    { id: 'shooting', label: 'Shooting now' },
                    { id: 'next', label: 'Up next' },
                    { id: 'later', label: 'Later' },
                    { id: 'done', label: 'Already shot' },
                  ]}
                  wrap
                />
              </div>
            )}
          </Group>

          <Group label="Arrows per target">
            <Segmented<'1' | '2'>
              value={String(p.arrowsPerTarget) as '1' | '2'}
              onChange={(v) => p.setArrowsPerTarget(v === '1' ? 1 : 2)}
              options={[
                { id: '1', label: '1 Arrow' },
                { id: '2', label: '2 Arrows' },
              ]}
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
              Tournament configuration, not a scorekeeper setting — the round adapts on
              its own. Max {p.maxTargetScore} per target. Switching clears the round.
            </p>
          </Group>

          <Group label="Mulligan policy">
            <Segmented<'off' | '1' | '2' | '3'>
              value={p.mulligans.allowed ? (String(p.mulligans.perRound) as '1' | '2' | '3') : 'off'}
              onChange={(v) =>
                p.setMulligans(v === 'off' ? { allowed: false, perRound: 0 } : { allowed: true, perRound: Number(v) })
              }
              options={[
                { id: 'off', label: 'Not allowed' },
                { id: '1', label: '1 / round' },
                { id: '2', label: '2 / round' },
                { id: '3', label: '3 / round' },
              ]}
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
              Drives the Use mulligan button on the camera result card and the badges on the scorecard.
            </p>
          </Group>

          <Group label="Scorekeeping">
            <Segmented
              value={p.mode}
              onChange={(m) => p.setMode(m)}
              options={[
                { id: 'dual', label: 'Two cards' },
                { id: 'single', label: 'One card' },
              ]}
            />
            {p.mode === 'dual' && (
              <div className="mt-2">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Differences between the two cards
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(
                    new Set([0, 1, 3, MISMATCH_SEEDS.length]),
                  ).map((n) => (
                    <Chip
                      key={n}
                      active={p.mismatchCount === n}
                      onClick={() => p.setMismatchCount(n)}
                    >
                      {n === 0 ? 'None' : `${n}`}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
          </Group>

          <Group label="Edge cases">
            <div className="flex flex-wrap gap-1.5">
              {ARCHERS.filter((a) => !p.isDnf(a.id)).map((a) => (
                <Chip key={a.id} onClick={() => p.markDnf(a.id)}>
                  {a.name.split(' ')[0]} withdraws
                </Chip>
              ))}
              <Chip onClick={p.skipTarget}>Skip this target</Chip>
              {p.iAmScorekeeper &&
                ARCHERS.filter((a) => !p.scorekeeperIds.includes(a.id)).slice(0, 1)
                  .map((a) => (
                    <Chip key={a.id} onClick={() => p.initiateTransfer(a.id)}>
                      Hand card to {a.name.split(' ')[0]}
                    </Chip>
                  ))}
            </div>
            {p.skipped.length > 0 && (
              <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">
                Skipped: {p.skipped.join(', ')}
              </p>
            )}
          </Group>
        </>
      )}
    </div>
  )
}

const SCREEN_MAP: { flow: string; screens: { id: ScreenId; label: string }[] }[] = [
  {
    flow: 'Account',
    screens: [
      { id: 'welcome', label: 'Welcome' },
      { id: 'login', label: 'Log in' },
      { id: 'signupIntent', label: 'Sign up · role' },
      { id: 'signupDetails', label: 'Sign up · details' },
      { id: 'signupClub', label: 'Sign up · club' },
    ],
  },
  {
    flow: 'Archer',
    screens: [
      { id: 'archerHome', label: 'Home' },
      { id: 'find', label: 'Find tournaments' },
      { id: 'tournament', label: 'Tournament' },
      { id: 'register', label: 'Register · division' },
      { id: 'registerConfirm', label: 'Register · confirm' },
      { id: 'registerPay', label: 'Register · payment' },
      { id: 'registerDone', label: 'Register · success' },
      { id: 'leaderboard', label: 'Leaderboard' },
      { id: 'group', label: 'Group setup' },
      { id: 'lobby', label: 'Lobby' },
      { id: 'round', label: 'Round' },
      { id: 'scorecard', label: 'Scorecard' },
    ],
  },
  {
    flow: 'Camera',
    screens: [
      { id: 'camArrive', label: 'Arrival' },
      { id: 'camLive', label: 'Viewfinder' },
      { id: 'camResult', label: 'Result · clean hit' },
      { id: 'camResultLow', label: 'Result · low confidence' },
      { id: 'camResultMiss', label: 'Result · miss' },
      { id: 'camResultMulligan', label: 'Result · mulligan' },
      { id: 'camSummary', label: 'Target summary' },
    ],
  },
  {
    flow: 'Replay',
    screens: [
      { id: 'replayHit', label: 'Hit' },
      { id: 'replayMiss', label: 'Miss' },
      { id: 'replayHost', label: 'Host override' },
    ],
  },
  {
    flow: 'Host',
    screens: [
      { id: 'hostHome', label: 'Home (phone)' },
      { id: 'hostCreate', label: 'Setup · details' },
      { id: 'hostCreateDivisions', label: 'Setup · divisions' },
      { id: 'hostCreateScoring', label: 'Setup · scoring' },
      { id: 'hostCreateCourse', label: 'Setup · course' },
      { id: 'hostCreateGroups', label: 'Setup · groups' },
      { id: 'hostCreateReview', label: 'Setup · review' },
      { id: 'hostPublished', label: 'Published (phone)' },
      { id: 'hostRegistrations', label: 'Registrations' },
      { id: 'hostLive', label: 'Live control' },
      { id: 'hostResults', label: 'Results' },
    ],
  },
]

/** Every screen, one click away, with the current one highlighted. */
function ScreenMap() {
  const { currentScreen, jumpTo } = useProto()
  return (
    <Group label="Screens">
      <div className="flex flex-col gap-2.5">
        {SCREEN_MAP.map(({ flow, screens }) => (
          <div key={flow} className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3">
            <span className="w-16 shrink-0 pt-1.5 text-[11px] font-semibold text-muted-foreground">
              {flow}
            </span>
            <div className="flex flex-1 flex-wrap gap-1.5">
              {screens.map((s) => (
                <Chip key={s.id} active={currentScreen === s.id} onClick={() => jumpTo(s.id)}>
                  {s.label}
                </Chip>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Group>
  )
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-3.5">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      {children}
    </section>
  )
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
  wrap,
}: {
  value: T
  onChange: (v: T) => void
  options: { id: T; label: string }[]
  wrap?: boolean
}) {
  return (
    <div className={cn('flex gap-1.5', wrap ? 'flex-wrap' : 'flex-nowrap')}>
      {options.map((o) => {
        const active = o.id === value
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            aria-pressed={active}
            className={cn(
              'rounded-xl px-2.5 py-2 text-[12px] font-semibold transition-colors',
              wrap ? '' : 'flex-1',
            )}
            style={{
              backgroundColor: active ? 'var(--primary)' : 'var(--secondary)',
              color: active ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
            }}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

function Chip({
  children,
  onClick,
  active,
}: {
  children: React.ReactNode
  onClick: () => void
  active?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-xl border px-2.5 py-1.5 text-[12px] font-semibold transition-colors"
      style={{
        borderColor: active ? 'var(--primary)' : 'var(--border)',
        backgroundColor: active
          ? 'color-mix(in oklch, var(--primary) 12%, transparent)'
          : 'transparent',
        color: active ? 'var(--primary)' : 'var(--foreground)',
      }}
    >
      {children}
    </button>
  )
}
