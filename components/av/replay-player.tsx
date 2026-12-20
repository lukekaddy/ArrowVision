'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, ShieldCheck, Snail, X } from 'lucide-react'
import { BOX_ASPECT, LIVE_RINGS, archerName, type Shot } from '@/lib/arrowvision'
import { useProto } from '@/hooks/use-prototype'
import { TargetBox, scoreColor } from '@/components/av/target-box'
import { ConfidenceBadge, MulliganBadge, SourceBadge } from '@/components/av/shot-parts'
import { cn } from '@/lib/utils'

const FRAMES = 48
const DURATION_MS = 1800

/** Renders the open replay inside the nearest positioned frame (phone or desktop). */
export function ReplayOverlay({ variant }: { variant: 'phone' | 'desktop' }) {
  const { replay, closeReplay } = useProto()
  if (!replay) return null
  const body = (
    <ReplayPlayer
      key={replay.shot.id}
      shot={replay.shot}
      startWithOverride={replay.override}
      onClose={closeReplay}
      layout={variant}
    />
  )
  if (variant === 'phone') {
    return (
      <div className="absolute inset-0 z-[70] flex animate-in flex-col bg-background duration-300 slide-in-from-bottom">
        {body}
      </div>
    )
  }
  return (
    <div
      className="absolute inset-0 z-[70] flex items-center justify-center bg-black/60 p-6 animate-in fade-in"
      onClick={closeReplay}
    >
      <div
        className="flex max-h-full w-[700px] flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {body}
      </div>
    </div>
  )
}

function ReplayPlayer({
  shot,
  startWithOverride,
  onClose,
  layout,
}: {
  shot: Shot
  startWithOverride: boolean
  onClose: () => void
  layout: 'phone' | 'desktop'
}) {
  const { role, overrideShot } = useProto()
  const isHost = role === 'host'

  const [t, setT] = useState(0)
  const tRef = useRef(0)
  const [playing, setPlaying] = useState(true)
  const [slow, setSlow] = useState(false)
  const [panelOpen, setPanelOpen] = useState(startWithOverride && isHost)
  const [value, setValue] = useState<number | null>(null)
  const [reason, setReason] = useState('')

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = now - last
      last = now
      tRef.current = Math.min(1, tRef.current + dt / (DURATION_MS * (slow ? 4 : 1)))
      setT(tRef.current)
      if (tRef.current >= 1) setPlaying(false)
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, slow])

  const seek = (n: number) => {
    tRef.current = Math.min(1, Math.max(0, n))
    setT(tRef.current)
  }
  const togglePlay = () => {
    if (playing) return setPlaying(false)
    if (tRef.current >= 1) seek(0)
    setPlaying(true)
  }
  const step = (dir: 1 | -1) => {
    setPlaying(false)
    seek(Math.round(tRef.current * FRAMES + dir) / FRAMES)
  }

  // Arrow path in SVG space (x: 0–100, y: 0–125). It enters from lower left.
  const hit = { x: shot.hit.x, y: shot.hit.y * BOX_ASPECT }
  const start = { x: hit.x - 78, y: hit.y + 52 }
  const dir = { x: hit.x - start.x, y: hit.y - start.y }
  const len = Math.hypot(dir.x, dir.y)
  const u = { x: dir.x / len, y: dir.y / len }
  const end = shot.missed ? { x: hit.x + dir.x * 0.9, y: hit.y + dir.y * 0.9 } : hit
  const ease = (n: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, n)), 2.2)
  const at = (n: number) => ({
    x: start.x + (end.x - start.x) * ease(n),
    y: start.y + (end.y - start.y) * ease(n),
  })
  const SHAFT = 20
  const arrowAt = (n: number) => {
    const head = at(n)
    return { head, tail: { x: head.x - u.x * SHAFT, y: head.y - u.y * SHAFT } }
  }
  const main = arrowAt(t)
  const ghosts = playing && t < 0.9 ? [0.03, 0.06, 0.09].map((k) => arrowAt(t - k)) : []
  const final = t >= 1
  const landed = !shot.missed && t >= 0.93

  const frame = Math.min(FRAMES, Math.round(t * FRAMES))
  const clockMs = Math.round(t * DURATION_MS)

  const canApply = value !== null && value !== shot.finalScore && reason.trim().length >= 3

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Shot replay
          </p>
          <h2 className="truncate text-[16px] font-semibold text-foreground">
            {archerName(shot.archerId)}
            <span className="font-medium text-muted-foreground">
              {' '}
              · Target {shot.target}
              {shot.arrow === 2 || shot.mulligan ? ` · Arrow ${shot.arrow}` : ''}
            </span>
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close replay"
          className="flex size-9 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
        >
          <X className="size-4" />
        </button>
      </div>

      <div
        className={cn(
          'flex-1 overflow-y-auto',
          layout === 'phone' && 'bg-card/40',
          layout === 'desktop' && 'grid grid-cols-[300px_1fr] items-start gap-2 p-3',
        )}
      >
        <TargetBox hit={final && !shot.missed ? shot.hit : null} score={shot.finalScore}>
          <svg
            viewBox={`0 0 100 ${100 * BOX_ASPECT}`}
            className="pointer-events-none absolute inset-0 size-full"
            aria-hidden
          >
            {ghosts.map((g, i) => (
              <line
                key={i}
                x1={g.tail.x}
                y1={g.tail.y}
                x2={g.head.x}
                y2={g.head.y}
                stroke="white"
                strokeOpacity={0.25 - i * 0.07}
                strokeWidth={0.7}
                strokeLinecap="round"
              />
            ))}
            <line
              x1={main.tail.x}
              y1={main.tail.y}
              x2={main.head.x}
              y2={main.head.y}
              stroke="white"
              strokeWidth={0.9}
              strokeLinecap="round"
            />
            <line
              x1={main.tail.x}
              y1={main.tail.y}
              x2={main.tail.x + u.x * 5}
              y2={main.tail.y + u.y * 5}
              stroke="oklch(0.85 0.17 120)"
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            {landed && (
              <circle
                cx={hit.x}
                cy={hit.y}
                r={4}
                fill="none"
                stroke={scoreColor(shot.finalScore, LIVE_RINGS)}
                strokeWidth={0.6}
                className="animate-ping"
                style={{ transformOrigin: `${hit.x}px ${hit.y}px` }}
              />
            )}
          </svg>

          <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 font-mono text-[11px] font-semibold text-white">
            <span className="size-1.5 rounded-full" style={{ backgroundColor: 'var(--destructive)' }} />
            {(clockMs / 1000).toFixed(2)}s
            <span className="text-white/60">/ {(DURATION_MS / 1000).toFixed(2)}s</span>
          </div>
          {slow && (
            <div className="absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold text-white">
              0.25x
            </div>
          )}

          {final && (
            <div
              className="absolute inset-x-0 bottom-4 flex animate-in justify-center duration-300 zoom-in-90 fade-in"
              aria-live="polite"
            >
              <span
                className="rounded-2xl px-5 py-2 text-[26px] font-bold leading-none tabular-nums"
                style={{
                  backgroundColor: 'var(--background)',
                  color: scoreColor(shot.finalScore, LIVE_RINGS),
                  border: `2px solid ${scoreColor(shot.finalScore, LIVE_RINGS)}`,
                }}
              >
                {shot.missed ? 'Miss' : shot.finalScore}
              </span>
            </div>
          )}
        </TargetBox>

        <div className="px-4 pt-3">
          <input
            type="range"
            min={0}
            max={1000}
            value={Math.round(t * 1000)}
            onChange={(e) => {
              setPlaying(false)
              seek(Number(e.target.value) / 1000)
            }}
            aria-label="Scrub replay"
            className="h-2 w-full cursor-pointer accent-[var(--primary)]"
          />
          <div className="mt-1 flex justify-between font-mono text-[10px] text-muted-foreground">
            <span>Frame {frame}</span>
            <span>{FRAMES}</span>
          </div>

          <div className="mt-2 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setSlow((s) => !s)}
              aria-pressed={slow}
              aria-label="Slow motion"
              className="flex h-10 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold"
              style={{
                borderColor: slow ? 'var(--primary)' : 'var(--border)',
                color: slow ? 'var(--primary)' : 'var(--muted-foreground)',
              }}
            >
              <Snail className="size-4" />
              Slow-mo
            </button>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous frame"
              className="flex size-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'Pause' : 'Play'}
              className="flex size-14 items-center justify-center rounded-full"
              style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
            >
              {playing ? <Pause className="size-6 fill-current" /> : <Play className="size-6 fill-current" />}
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next frame"
              className="flex size-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <SourceBadge source={shot.source} />
            <ConfidenceBadge confidence={shot.confidence} />
            {shot.mulligan && <MulliganBadge />}
          </div>
          {shot.source === 'override' && shot.overrideReason && (
            <p className="mt-2 rounded-xl bg-secondary/60 px-3 py-2 text-[12px] leading-relaxed text-muted-foreground">
              <span className="font-semibold text-foreground">Host override.</span>{' '}
              {shot.overrideReason}
            </p>
          )}

          {isHost && (
            <div className="mt-3 pb-4">
              {!panelOpen ? (
                <button
                  type="button"
                  onClick={() => setPanelOpen(true)}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card text-[13px] font-semibold text-foreground"
                >
                  <ShieldCheck className="size-4" />
                  Override score
                </button>
              ) : (
                <div className="rounded-2xl border border-border bg-card p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                    Override score
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {LIVE_RINGS.map((r) => {
                      const active = value === r
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setValue(r)}
                          aria-pressed={active}
                          className="h-9 min-w-11 rounded-xl border px-3 font-mono text-[14px] font-bold"
                          style={{
                            borderColor: active ? 'var(--primary)' : 'var(--border)',
                            backgroundColor: active
                              ? 'color-mix(in oklch, var(--primary) 14%, transparent)'
                              : 'transparent',
                            color: r === shot.finalScore ? 'var(--muted-foreground)' : 'var(--foreground)',
                          }}
                        >
                          {r === 0 ? 'Miss' : r}
                        </button>
                      )
                    })}
                  </div>
                  <label className="mt-3 block text-[11px] font-semibold text-muted-foreground" htmlFor="override-reason">
                    Reason (required)
                  </label>
                  <textarea
                    id="override-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={2}
                    placeholder="e.g. Arrow clearly inside the ten ring on the replay"
                    className="mt-1 w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground"
                  />
                  <button
                    type="button"
                    disabled={!canApply}
                    onClick={() => canApply && overrideShot(shot, value as number, reason.trim())}
                    className="mt-2 flex h-11 w-full items-center justify-center rounded-xl text-[14px] font-bold disabled:opacity-40"
                    style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
                  >
                    Apply override
                  </button>
                </div>
              )}
            </div>
          )}
          {!isHost && <div className="pb-4" />}
        </div>
      </div>
    </div>
  )
}
