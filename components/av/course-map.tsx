'use client'

import type { CSSProperties } from 'react'
import { Flag } from 'lucide-react'
import type { CourseTarget, Point } from '@/lib/arrowvision'
import { cn } from '@/lib/utils'

export type MapMarker = {
  target: number
  label: string
  tone?: 'gold' | 'destructive' | 'primary' | 'muted'
}

type CourseMapProps = {
  course: CourseTarget[]
  selected?: number | null
  onSelect?: (target: number) => void
  /** Group markers, drawn on top of the pins. */
  markers?: MapMarker[]
  /** Highlights where the viewer is standing. */
  here?: number | null
  /** When set the map is a canvas: click anywhere to drop the selected pin. */
  onPlace?: (p: Point) => void
  /** An uploaded map image. Falls back to a drawn trail map. */
  mapImage?: string | null
  className?: string
}

const TONES: Record<NonNullable<MapMarker['tone']>, CSSProperties> = {
  gold: { backgroundColor: 'var(--gold)', color: 'var(--background)' },
  destructive: { backgroundColor: 'var(--destructive)', color: 'var(--background)' },
  primary: { backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' },
  muted: { backgroundColor: 'var(--muted-foreground)', color: 'var(--background)' },
}

/** Course map with a numbered pin per target. Used to browse, to control and to build. */
export function CourseMap({
  course,
  selected,
  onSelect,
  markers = [],
  here,
  onPlace,
  mapImage,
  className,
}: CourseMapProps) {
  const placed = course.filter((t) => t.pin)
  const trail = placed.map((t) => `${t.pin!.x},${t.pin!.y}`).join(' ')
  const markerAt = (target: number) => course.find((t) => t.number === target)?.pin

  return (
    <div
      className={cn(
        'relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border bg-secondary',
        onPlace && 'cursor-crosshair',
        className,
      )}
      style={{
        backgroundImage:
          'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)',
        backgroundSize: '10% 12.5%',
      }}
      onClick={(e) => {
        if (!onPlace) return
        const rect = e.currentTarget.getBoundingClientRect()
        onPlace({
          x: Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10,
          y: Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10,
        })
      }}
    >
      {mapImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={mapImage} alt="Uploaded course map" className="absolute inset-0 size-full object-cover" />
      )}

      {!mapImage && trail && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full"
          aria-hidden
        >
          <polygon
            points={trail}
            fill="color-mix(in oklch, var(--success) 7%, transparent)"
            stroke="var(--muted-foreground)"
            strokeOpacity={0.55}
            strokeWidth={1.5}
            strokeDasharray="5 4"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}

      {!mapImage && (
        <span className="pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full bg-card/90 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          <Flag className="size-3" />
          Clubhouse
        </span>
      )}

      {placed.map((t) => {
        const isSel = selected === t.number
        const isHere = here === t.number
        return (
          <button
            key={t.number}
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onSelect?.(t.number)
            }}
            aria-label={`Target ${t.number}, ${t.animal}, ${t.yardage} yards`}
            aria-pressed={isSel}
            className={cn(
              'absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border font-mono font-bold transition-all',
              isSel ? 'z-10 size-7 text-[11px]' : 'size-5 text-[9px]',
              isHere && !isSel && 'ring-2 ring-offset-1 ring-offset-background',
            )}
            style={{
              left: `${t.pin!.x}%`,
              top: `${t.pin!.y}%`,
              backgroundColor: isSel ? 'var(--gold)' : 'var(--card)',
              borderColor: isSel ? 'var(--gold)' : 'var(--muted-foreground)',
              color: isSel ? 'var(--background)' : 'var(--foreground)',
              ...(isHere ? ({ '--tw-ring-color': 'var(--primary)' } as CSSProperties) : {}),
            }}
          >
            {t.number}
          </button>
        )
      })}

      {markers.map((m) => {
        const pin = markerAt(m.target)
        if (!pin) return null
        return (
          <span
            key={`${m.label}-${m.target}`}
            className="pointer-events-none absolute z-20 flex h-6 min-w-6 -translate-x-1/2 -translate-y-[130%] items-center justify-center rounded-full px-1.5 text-[10px] font-bold shadow"
            style={{ left: `${pin.x}%`, top: `${pin.y}%`, ...TONES[m.tone ?? 'gold'] }}
          >
            {m.label}
          </span>
        )
      })}
    </div>
  )
}

/** What a tapped pin says: animal and yardage. */
export function PinCallout({ target }: { target: CourseTarget | undefined }) {
  return (
    <div className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-secondary/60 px-3.5 py-2.5">
      {target ? (
        <>
          <span className="flex items-center gap-2.5">
            <span
              className="flex size-7 items-center justify-center rounded-full font-mono text-[12px] font-bold"
              style={{ backgroundColor: 'var(--gold)', color: 'var(--background)' }}
            >
              {target.number}
            </span>
            <span className="text-[14px] font-semibold text-foreground">{target.animal}</span>
          </span>
          <span className="font-mono text-[13px] font-bold text-foreground">{target.yardage} yd</span>
        </>
      ) : (
        <span className="text-[12px] text-muted-foreground">Tap a pin to see the animal and yardage.</span>
      )}
    </div>
  )
}
