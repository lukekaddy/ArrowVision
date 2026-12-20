'use client'

import type { ReactNode } from 'react'
import {
  BOX_ASPECT,
  CAMERA_IMAGE,
  LIVE_RINGS,
  TARGET_CENTER,
  zoneRadii,
  type Point,
} from '@/lib/arrowvision'
import { cn } from '@/lib/utils'

export function scoreColor(score: number, rings: number[] = LIVE_RINGS): string {
  if (score <= 0) return 'var(--destructive)'
  if (score === Math.max(...rings)) return 'var(--gold)'
  const lowest = Math.min(...rings.filter((r) => r > 0))
  return score === lowest ? 'var(--foreground)' : 'var(--success)'
}

type TargetBoxProps = {
  className?: string
  hit?: Point | null
  score?: number
  rings?: number[]
  /** Draw the scoring rings (labelled) over the animal. */
  zones?: boolean
  /** Makes the marker draggable. */
  onMove?: (p: Point) => void
  children?: ReactNode
}

/**
 * The 3-D foam animal as the camera sees it, with an optional hit marker and
 * scoring rings. Coordinates are percentages of the box so a shot looks the
 * same in the viewfinder, the result card, the replay and a thumbnail.
 */
export function TargetBox({
  className,
  hit,
  score = 0,
  rings = LIVE_RINGS,
  zones,
  onMove,
  children,
}: TargetBoxProps) {
  const zoneValues = rings.filter((r) => r > 0).sort((a, b) => b - a)
  const radii = zoneRadii(zoneValues.length)

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!onMove) return
    const rect = e.currentTarget.getBoundingClientRect()
    onMove({
      x: Math.min(98, Math.max(2, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.min(98, Math.max(2, ((e.clientY - rect.top) / rect.height) * 100)),
    })
  }

  return (
    <div
      className={cn(
        'relative aspect-[4/5] w-full overflow-hidden bg-secondary',
        onMove && 'touch-none cursor-crosshair',
        className,
      )}
      onPointerDown={(e) => {
        if (!onMove) return
        e.currentTarget.setPointerCapture(e.pointerId)
        move(e)
      }}
      onPointerMove={(e) => e.buttons === 1 && move(e)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={CAMERA_IMAGE}
        alt="3-D foam deer target on the course"
        className="absolute inset-0 size-full select-none object-cover"
        draggable={false}
      />

      {zones && (
        <svg
          viewBox={`0 0 100 ${100 * BOX_ASPECT}`}
          className="pointer-events-none absolute inset-0 size-full"
          aria-hidden
        >
          {radii.map((r, i) => (
            <g key={i}>
              <circle
                cx={TARGET_CENTER.x}
                cy={TARGET_CENTER.y * BOX_ASPECT}
                r={r}
                fill="none"
                stroke="white"
                strokeOpacity={0.55}
                strokeWidth={0.35}
                strokeDasharray="1.2 1.2"
              />
              <text
                x={TARGET_CENTER.x}
                y={TARGET_CENTER.y * BOX_ASPECT - r + 3}
                textAnchor="middle"
                fontSize={3.2}
                fontWeight={700}
                fill="white"
                stroke="black"
                strokeWidth={0.7}
                paintOrder="stroke"
              >
                {zoneValues[i]}
              </text>
            </g>
          ))}
        </svg>
      )}

      {hit && (
        <span
          className={cn(
            'absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 bg-black/25',
            onMove ? 'size-9' : 'size-6',
          )}
          style={{
            left: `${hit.x}%`,
            top: `${hit.y}%`,
            borderColor: scoreColor(score, rings),
            boxShadow: '0 0 0 2px rgb(0 0 0 / 0.45)',
          }}
          aria-hidden
        >
          <span
            className="size-1.5 rounded-full"
            style={{ backgroundColor: scoreColor(score, rings) }}
          />
        </span>
      )}
      {children}
    </div>
  )
}
