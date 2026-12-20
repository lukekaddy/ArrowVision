'use client'

import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Camera,
  Check,
  ChevronLeft,
  Hand,
  RotateCcw,
  Square,
  Video,
  Wand2,
} from 'lucide-react'
import { TOTAL_TARGETS, archerById, stakeFor } from '@/lib/tournament'
import {
  CAMERA_IMAGE,
  LIVE_RINGS,
  LOW_CONFIDENCE,
  RULE_LABELS,
  courseFor,
  formatClock,
  type CamScenario,
} from '@/lib/arrowvision'
import { useProto } from '@/hooks/use-prototype'
import { PrimaryButton, SecondaryButton } from '@/components/screen'
import { TargetBox, scoreColor } from '@/components/av/target-box'
import {
  ConfidenceBadge,
  MulliganBadge,
  ScoreChip,
  ShotThumb,
} from '@/components/av/shot-parts'
import { cn } from '@/lib/utils'

/** Camera mode: the phone on a tripod becomes the scorer for the whole group. */
export function CameraFlow() {
  const { cam } = useProto()
  if (cam.phase === 'arrive') return <CameraArrive />
  if (cam.phase === 'summary') return <CameraSummary />
  return <CameraLive />
}

function useTargetInfo() {
  const { currentTarget } = useProto()
  const course = courseFor('tomahawk', 42)
  return course.find((c) => c.number === currentTarget) ?? course[0]
}

// ── 1. Arrival ──────────────────────────────────────────────────────────────

function CameraArrive() {
  const {
    camStart,
    camOrder,
    currentTarget,
    arrowsPerTarget,
    mulligans,
    mulligansLeft,
    setRoundScreen,
    targetShots,
  } = useProto()
  const info = useTargetInfo()
  const resuming = targetShots.length > 0

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-4 pb-4 pt-5">
        <button
          type="button"
          onClick={() => setRoundScreen('archer')}
          className="mb-3 flex items-center gap-1 text-[12px] font-semibold text-muted-foreground"
        >
          <ChevronLeft className="size-4" />
          My round
        </button>

        <div className="overflow-hidden rounded-3xl border border-border bg-card">
          <div className="relative h-36">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={CAMERA_IMAGE} alt="" className="size-full object-cover" style={{ objectPosition: '50% 55%' }} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide opacity-80">You&apos;ve arrived at</p>
                <p className="font-mono text-4xl font-bold leading-none">Target {currentTarget}</p>
              </div>
              <div className="text-right">
                <p className="text-[14px] font-semibold">{info.animal}</p>
                <p className="font-mono text-[12px] opacity-80">{info.yardage} yd</p>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-3 p-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                Scoring rules · {RULE_LABELS.ibo}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {LIVE_RINGS.map((r) => (
                  <span key={r} className="min-w-9 rounded-lg bg-secondary px-2 py-1 text-center font-mono text-[12px] font-bold text-foreground">
                    {r === 0 ? 'M' : r}
                  </span>
                ))}
                <span className="text-[12px] text-muted-foreground">
                  · {arrowsPerTarget} {arrowsPerTarget === 1 ? 'arrow' : 'arrows'} each
                </span>
              </div>
              <p className="mt-1.5 text-[12px] text-muted-foreground">
                {mulligans.allowed ? `${mulligans.perRound} mulligans per archer, per round` : 'No mulligans'}
              </p>
            </div>
          </div>
        </div>

        <p className="mb-2 mt-4 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          Shooting order
        </p>
        <ol className="flex flex-col gap-1.5">
          {camOrder.map((id, i) => {
            const a = archerById(id)
            const s = stakeFor(id)
            const left = mulligansLeft(id)
            return (
              <li key={id} className="flex items-center gap-3 rounded-2xl border border-border bg-card px-3.5 py-2.5">
                <span className="w-4 font-mono text-[12px] font-bold text-muted-foreground">{i + 1}</span>
                <span className="size-2.5 rounded-full" style={{ backgroundColor: s.color }} aria-hidden />
                <span className="flex-1 text-[14px] font-semibold text-foreground">{a.name}</span>
                {mulligans.allowed && (
                  <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                    <RotateCcw className="size-3" />
                    {left} left
                  </span>
                )}
              </li>
            )
          })}
        </ol>

        <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-secondary/60 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
          <Camera className="mt-0.5 size-4 shrink-0" />
          Mount the phone on the tripod facing the target. Keep the whole animal in frame and the shooting line out of it.
        </div>
      </div>

      <div className="border-t border-border bg-card/80 px-3 pb-4 pt-3 backdrop-blur">
        <PrimaryButton onClick={camStart}>
          <Video className="size-4" />
          {resuming ? 'Resume live scoring' : 'Start live scoring'}
        </PrimaryButton>
        <SecondaryButton className="mt-2" onClick={() => setRoundScreen('archer')}>
          Enter scores manually instead
        </SecondaryButton>
      </div>
    </div>
  )
}

// ── 2–4. Viewfinder, result card ────────────────────────────────────────────

function CameraLive() {
  const { cam, camStop, camTurns, camStep, currentTurn, currentTarget, arrowsPerTarget, shots, setRoundScreen } =
    useProto()
  const info = useTargetInfo()
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [])

  const shooter = currentTurn ? archerById(currentTurn.archerId) : null
  const isReshoot =
    !!currentTurn &&
    shots.some(
      (s) =>
        s.replaced &&
        s.archerId === currentTurn.archerId &&
        s.target === currentTarget &&
        s.arrow === currentTurn.arrow,
    )

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-black text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={CAMERA_IMAGE}
        alt="Live camera view of the target"
        className="absolute inset-0 size-full object-cover"
        style={{ objectPosition: '50% 55%' }}
      />
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/75 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/80 to-transparent" />

      {/* Corner brackets sell the "framed target" feeling. */}
      <div className="pointer-events-none absolute inset-x-10 bottom-60 top-28" aria-hidden>
        {['left-0 top-0 border-l-2 border-t-2', 'right-0 top-0 border-r-2 border-t-2', 'bottom-0 left-0 border-b-2 border-l-2', 'bottom-0 right-0 border-b-2 border-r-2'].map(
          (c) => (
            <span key={c} className={cn('absolute size-6 border-white/70', c)} />
          ),
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between gap-2 px-3 pt-4">
        <span className="flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 backdrop-blur">
          <span className="size-2 animate-pulse rounded-full" style={{ backgroundColor: 'var(--destructive)' }} />
          <span className="text-[11px] font-bold tracking-wide">REC</span>
          <span className="font-mono text-[11px] opacity-80">{formatClock(seconds)}</span>
        </span>
        <span className="min-w-0 truncate rounded-full bg-black/55 px-3 py-1 text-[12px] font-semibold backdrop-blur">
          T{currentTarget} · {info.animal} · {info.yardage} yd
        </span>
        <button
          type="button"
          onClick={() => {
            camStop()
            setRoundScreen('archer')
          }}
          aria-label="Stop live scoring"
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-black/55 backdrop-blur"
        >
          <Square className="size-3.5 fill-current" />
        </button>
      </div>

      {/* Every turn at this target, in order — thumbnails appear as clips land. */}
      <TurnStrip />

      <div className="relative z-10 mt-auto px-3 pb-3">
        {cam.phase === 'live' && shooter && (
          <>
            <div className="rounded-2xl bg-black/60 px-4 py-3 backdrop-blur">
              <p className="text-[10px] font-bold uppercase tracking-wide opacity-70">Now shooting</p>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[22px] font-semibold leading-tight">{shooter.name}</p>
                <p className="font-mono text-[12px] opacity-80">
                  {camStep + 1} of {camTurns.length}
                  {arrowsPerTarget === 2 && currentTurn ? ` · arrow ${currentTurn.arrow}` : ''}
                </p>
              </div>
              {isReshoot && (
                <p className="mt-1 text-[12px] font-semibold" style={{ color: 'var(--gold)' }}>
                  Mulligan re-shoot
                </p>
              )}
            </div>
            <SimulateBar />
          </>
        )}
      </div>

      {cam.phase === 'result' && cam.pending && <ResultCard />}
    </div>
  )
}

function TurnStrip() {
  const { camTurns, camStep, targetShots, openReplay } = useProto()
  return (
    <div className="relative z-10 mt-3 flex gap-2 overflow-x-auto px-3 [scrollbar-width:none]">
      {camTurns.map((t, i) => {
        const shot = targetShots.find((s) => s.archerId === t.archerId && s.arrow === t.arrow)
        const current = i === camStep
        const a = archerById(t.archerId)
        return (
          <div
            key={`${t.archerId}-${t.arrow}`}
            className="flex shrink-0 items-center gap-1.5 rounded-xl px-2 py-1.5 backdrop-blur"
            style={{
              backgroundColor: current ? 'color-mix(in oklch, var(--primary) 85%, black)' : 'rgb(0 0 0 / 0.55)',
              color: current ? 'var(--primary-foreground)' : 'white',
            }}
          >
            {shot ? (
              <ShotThumb shot={shot} size={30} onClick={() => openReplay(shot)} />
            ) : (
              <span className="flex size-[30px] items-center justify-center rounded-lg border border-dashed border-white/40 font-mono text-[11px] opacity-70">
                {i + 1}
              </span>
            )}
            <span className="text-[11px] font-semibold leading-tight">
              {a.firstName}
              <span className="block font-mono text-[10px] opacity-75">
                {shot ? (shot.missed ? 'Miss' : shot.finalScore) : current ? 'Up' : '—'}
              </span>
            </span>
          </div>
        )
      })}
    </div>
  )
}

/** Stand-in for the vision model: choose what the next detected arrow looks like. */
function SimulateBar() {
  const { camSimulate } = useProto()
  const options: { id: CamScenario; label: string }[] = [
    { id: 'hit', label: 'Clean hit' },
    { id: 'low', label: 'Low confidence' },
    { id: 'miss', label: 'Miss' },
  ]
  return (
    <div className="mt-2 rounded-2xl border border-dashed border-white/40 bg-black/50 p-2 backdrop-blur">
      <p className="mb-1.5 flex items-center gap-1.5 px-1 text-[10px] font-bold uppercase tracking-wide opacity-75">
        <Wand2 className="size-3" />
        Prototype · simulate the next arrow
      </p>
      <div className="grid grid-cols-3 gap-1.5">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => camSimulate(o.id)}
            className="h-10 rounded-xl bg-white/15 text-[12px] font-semibold transition-colors hover:bg-white/25"
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function ResultCard() {
  const {
    cam,
    camConfirm,
    camMulligan,
    camSetAdjusting,
    camMoveMarker,
    camSetScore,
    mulligansLeft,
    openReplay,
    currentTarget,
    arrowsPerTarget,
  } = useProto()
  const p = cam.pending
  if (!p) return null

  const a = archerById(p.archerId)
  const left = mulligansLeft(p.archerId)
  const low = p.confidence < LOW_CONFIDENCE
  const changed = p.finalScore !== p.suggestedScore
  const color = scoreColor(p.finalScore)

  if (cam.adjusting) {
    return (
      <Sheet label="Adjust score">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[15px] font-semibold text-foreground">{a.name}</p>
          <span className="font-mono text-[12px] text-muted-foreground">
            Target {currentTarget}
            {arrowsPerTarget === 2 ? ` · arrow ${p.arrow}` : ''}
          </span>
        </div>
        <p className="mt-0.5 text-[12px] text-muted-foreground">Drag the marker or pick a ring value.</p>
        <TargetBox
          className="mx-auto mt-2 max-w-[190px] rounded-xl"
          hit={p.hit}
          score={p.finalScore}
          zones
          onMove={camMoveMarker}
        />
        <div className="mt-2.5 flex justify-center gap-1.5">
          {LIVE_RINGS.map((r) => {
            const active = p.finalScore === r
            return (
              <button
                key={r}
                type="button"
                onClick={() => camSetScore(r)}
                aria-pressed={active}
                className="h-10 min-w-11 rounded-xl border-2 px-2 font-mono text-[14px] font-bold"
                style={{
                  borderColor: active ? scoreColor(r) : 'var(--border)',
                  color: scoreColor(r),
                  backgroundColor: active ? `color-mix(in oklch, ${scoreColor(r)} 16%, transparent)` : 'var(--card)',
                }}
              >
                {r === 0 ? 'Miss' : r}
              </button>
            )
          })}
        </div>
        <div className="mt-3 grid grid-cols-[1fr_2fr] gap-2">
          <SecondaryButton onClick={() => camSetAdjusting(false)}>Back</SecondaryButton>
          <PrimaryButton className="h-12" onClick={camConfirm}>
            <Check className="size-4" />
            Confirm {p.missed ? 'miss' : p.finalScore}
          </PrimaryButton>
        </div>
      </Sheet>
    )
  }

  return (
    <Sheet label="Shot result">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold text-foreground">{a.name}</p>
          <p className="font-mono text-[11px] text-muted-foreground">
            Target {currentTarget}
            {arrowsPerTarget === 2 ? ` · arrow ${p.arrow}` : ''}
          </p>
        </div>
        <ConfidenceBadge confidence={p.confidence} />
      </div>

      <div className="mt-3 flex gap-3">
        <TargetBox className="w-24 shrink-0 rounded-xl" hit={p.missed ? null : p.hit} score={p.finalScore}>
          {p.missed && (
            <span className="absolute inset-x-0 bottom-1.5 text-center text-[10px] font-bold uppercase text-white drop-shadow">
              Arrow passed
            </span>
          )}
        </TargetBox>
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              {changed ? 'Adjusted score' : 'Suggested score'}
            </p>
            <p className="font-mono text-[44px] font-bold leading-none" style={{ color }}>
              {p.missed ? 'Miss' : p.finalScore}
            </p>
            {changed && (
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Camera suggested {p.suggestedScore === 0 ? 'a miss' : p.suggestedScore}
              </p>
            )}
            {low && !changed && (
              <p className="mt-1 text-[11px] leading-snug" style={{ color: 'var(--destructive)' }}>
                Arrow is close to a ring line. Check the replay.
              </p>
            )}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <ShotThumb shot={p} size={48} onClick={() => openReplay(p)} label="Play replay of this shot" />
            <div className="flex flex-col items-start gap-1">
              <span className="text-[11px] font-semibold text-foreground">Replay</span>
              {p.mulligan && <MulliganBadge />}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2">
        <PrimaryButton className="h-12" onClick={camConfirm}>
          <Check className="size-4" />
          Confirm
        </PrimaryButton>
        <div className={cn('grid gap-2', left > 0 ? 'grid-cols-3' : p.missed ? 'grid-cols-1' : 'grid-cols-2')}>
          <SecondaryButton className="h-11 text-[13px]" onClick={() => camSetAdjusting(true)}>
            <Hand className="size-3.5" />
            Adjust
          </SecondaryButton>
          {!p.missed && (
            <SecondaryButton className="h-11 text-[13px]" onClick={() => camSetScore(0)}>
              Miss
            </SecondaryButton>
          )}
          {left > 0 && (
            <SecondaryButton className="h-11 text-[13px]" onClick={camMulligan}>
              <RotateCcw className="size-3.5" />
              Mulligan · {left}
            </SecondaryButton>
          )}
        </div>
      </div>
    </Sheet>
  )
}

function Sheet({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div
      role="dialog"
      aria-label={label}
      className="absolute inset-x-0 bottom-0 z-20 rounded-t-3xl border-t border-border bg-background p-4 text-foreground shadow-2xl animate-in slide-in-from-bottom duration-300"
    >
      <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" aria-hidden />
      {children}
    </div>
  )
}

// ── 5. Target summary ───────────────────────────────────────────────────────

function CameraSummary() {
  const {
    camOrder,
    currentTarget,
    arrowSlots,
    shotFor,
    myArrows,
    targetTotal,
    openReplay,
    camNextTarget,
    routeIndex,
    targetAt,
    maxTargetScore,
  } = useProto()
  const info = useTargetInfo()
  const last = routeIndex + 1 >= TOTAL_TARGETS
  const next = last ? null : courseFor('tomahawk', 42).find((c) => c.number === targetAt(routeIndex + 1))
  const groupTotal = camOrder.reduce((sum, id) => sum + (targetTotal(myArrows(id, currentTarget)) ?? 0), 0)

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-4 pb-4 pt-5">
        <div className="flex items-center gap-2.5">
          <span
            className="flex size-9 items-center justify-center rounded-full"
            style={{ backgroundColor: 'color-mix(in oklch, var(--success) 18%, transparent)', color: 'var(--success)' }}
          >
            <Check className="size-5" />
          </span>
          <div>
            <h2 className="text-[20px] font-semibold leading-tight text-foreground">Target {currentTarget} complete</h2>
            <p className="text-[12px] text-muted-foreground">
              {info.animal} · {info.yardage} yd · group total {groupTotal}/{maxTargetScore * camOrder.length}
            </p>
          </div>
        </div>

        <ul className="mt-4 flex flex-col gap-2">
          {camOrder.map((id) => {
            const a = archerById(id)
            const s = stakeFor(id)
            const total = targetTotal(myArrows(id, currentTarget))
            return (
              <li key={id} className="rounded-2xl border border-border bg-card p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: s.color }} aria-hidden />
                    {a.name}
                  </span>
                  <span className="font-mono text-[20px] font-bold tabular-nums text-foreground">{total ?? '—'}</span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-3">
                  {arrowSlots.map((arrow) => {
                    const shot = shotFor(id, currentTarget, arrow)
                    if (!shot) return null
                    return (
                      <div key={arrow} className="flex items-center gap-2">
                        <ShotThumb shot={shot} size={46} onClick={() => openReplay(shot)} />
                        <div className="flex flex-col items-start gap-1">
                          <ScoreChip score={shot.finalScore} missed={shot.missed} />
                          {shot.mulligan && <MulliganBadge />}
                          {shot.source !== 'auto' && (
                            <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                              {shot.source === 'override' ? 'Overridden' : 'Adjusted'}
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </li>
            )
          })}
        </ul>
        <p className="mt-3 text-center text-[11px] text-muted-foreground">Tap any clip to review the shot.</p>
      </div>

      <div className="border-t border-border bg-card/80 px-3 pb-4 pt-3 backdrop-blur">
        <PrimaryButton onClick={camNextTarget}>
          {last ? 'Finish round' : `Next target · T${next?.number} ${next?.animal}`}
          <ArrowRight className="size-4" />
        </PrimaryButton>
      </div>
    </div>
  )
}
