'use client'

import { Play, RotateCcw, Wand2, ShieldCheck, Hand } from 'lucide-react'
import {
  CAMERA_IMAGE,
  LIVE_RINGS,
  LOW_CONFIDENCE,
  thumbCrop,
  type Shot,
} from '@/lib/arrowvision'
import { scoreColor } from '@/components/av/target-box'
import { cn } from '@/lib/utils'

export function ScoreChip({
  score,
  missed,
  className,
}: {
  score: number
  missed?: boolean
  className?: string
}) {
  const color = scoreColor(score, LIVE_RINGS)
  return (
    <span
      className={cn('rounded px-1.5 py-0.5 font-mono text-[11px] font-bold', className)}
      style={{
        color,
        backgroundColor: `color-mix(in oklch, ${color} 18%, transparent)`,
      }}
    >
      {missed ? 'Miss' : score}
    </span>
  )
}

/** The ▶ that opens a shot's replay. */
export function PlayButton({
  onClick,
  label = 'Play replay',
  className,
}: {
  onClick: () => void
  label?: string
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      aria-label={label}
      className={cn(
        'flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground transition-colors hover:bg-primary hover:text-primary-foreground',
        className,
      )}
    >
      <Play className="size-3 fill-current" />
    </button>
  )
}

/** A clip thumbnail: the camera frame cropped around where the arrow landed. */
export function ShotThumb({
  shot,
  size = 44,
  onClick,
  label,
}: {
  shot: Shot
  size?: number
  onClick: () => void
  label?: string
}) {
  const crop = thumbCrop(shot.hit)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      aria-label={label ?? `Play replay, ${shot.missed ? 'miss' : `score ${shot.finalScore}`}`}
      className="relative shrink-0 overflow-hidden rounded-lg border border-border"
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${CAMERA_IMAGE})`,
        backgroundRepeat: 'no-repeat',
        ...crop,
      }}
    >
      <span className="absolute inset-0 flex items-center justify-center bg-black/35">
        <Play className="size-3.5 fill-white text-white" />
      </span>
      <span
        className="absolute bottom-0 right-0 rounded-tl px-1 font-mono text-[9px] font-bold"
        style={{
          backgroundColor: scoreColor(shot.finalScore, LIVE_RINGS),
          color: 'var(--background)',
        }}
      >
        {shot.missed ? 'M' : shot.finalScore}
      </span>
    </button>
  )
}

export function ConfidenceBadge({ confidence }: { confidence: number }) {
  const low = confidence < LOW_CONFIDENCE
  const color = low ? 'var(--destructive)' : 'var(--success)'
  return (
    <span
      className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
      style={{ color, backgroundColor: `color-mix(in oklch, ${color} 16%, transparent)` }}
    >
      {Math.round(confidence * 100)}% {low ? 'low confidence' : 'confident'}
    </span>
  )
}

export function SourceBadge({ source }: { source: Shot['source'] }) {
  const map = {
    auto: { label: 'Auto', Icon: Wand2 },
    manual: { label: 'Manual', Icon: Hand },
    override: { label: 'Host override', Icon: ShieldCheck },
  } as const
  const { label, Icon } = map[source]
  return (
    <span className="flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
      <Icon className="size-3" />
      {label}
    </span>
  )
}

export function MulliganBadge({ replaced }: { replaced?: boolean }) {
  return (
    <span
      className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
      style={{
        color: 'var(--gold)',
        backgroundColor: 'color-mix(in oklch, var(--gold) 16%, transparent)',
      }}
    >
      <RotateCcw className="size-3" />
      {replaced ? 'Replaced' : 'Mulligan'}
    </span>
  )
}
