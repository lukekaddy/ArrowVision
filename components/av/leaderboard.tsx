'use client'

import { useEffect, useMemo, useState } from 'react'
import { ARCHERS, DIVISIONS, ME_ID, STAKE_COLORS, divisionById } from '@/lib/tournament'
import { FIELD, fieldScore, fieldThrough } from '@/lib/arrowvision'
import { useProto } from '@/hooks/use-prototype'
import { Chip } from '@/components/screen'
import { cn } from '@/lib/utils'

export type Standing = {
  id: string
  name: string
  club: string
  score: number
  through: number
  isMe: boolean
}

/**
 * Standings for one division that tick like a real board: every few seconds
 * someone finishes a target and the row flashes as it re-sorts.
 */
export function useLiveStandings(divisionId: string, live = true) {
  const { routeIndex, arrowsPerTarget, runningTotal } = useProto()
  const [bumps, setBumps] = useState<Record<string, { pts: number; n: number }>>({})
  const [flash, setFlash] = useState<{ id: string; pts: number } | null>(null)

  const rows = useMemo<Standing[]>(() => {
    return FIELD.filter((a) => a.divisionId === divisionId)
      .map((a) => {
        const inGroup = ARCHERS.some((g) => g.id === a.id)
        const through = inGroup ? routeIndex : fieldThrough(a.id, routeIndex)
        const base = inGroup ? runningTotal(a.id) : fieldScore(a.id, through, arrowsPerTarget)
        const b = bumps[a.id]
        return {
          id: a.id,
          name: a.name,
          club: a.club,
          score: base + (b?.pts ?? 0),
          through: Math.min(42, through + (b?.n ?? 0)),
          isMe: a.id === ME_ID,
        }
      })
      .sort((x, y) => y.score - x.score)
  }, [divisionId, routeIndex, arrowsPerTarget, runningTotal, bumps])

  useEffect(() => {
    if (!live || routeIndex === 0) return
    const ids = FIELD.filter((a) => a.divisionId === divisionId && !ARCHERS.some((g) => g.id === a.id)).map((a) => a.id)
    if (ids.length === 0) return
    const timer = setInterval(() => {
      const id = ids[Math.floor(Math.random() * ids.length)]
      const pool = arrowsPerTarget === 2 ? [13, 16, 18, 19, 21] : [5, 8, 10, 11]
      const pts = pool[Math.floor(Math.random() * pool.length)]
      setBumps((prev) => ({ ...prev, [id]: { pts: (prev[id]?.pts ?? 0) + pts, n: (prev[id]?.n ?? 0) + 1 } }))
      setFlash({ id, pts })
      setTimeout(() => setFlash((f) => (f?.id === id ? null : f)), 1500)
    }, 3600)
    return () => clearInterval(timer)
  }, [divisionId, live, routeIndex, arrowsPerTarget])

  return { rows, flash }
}

export function DivisionTabs({
  value,
  onChange,
}: {
  value: string
  onChange: (id: string) => void
}) {
  return (
    <div role="tablist" aria-label="Division" className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
      {DIVISIONS.map((d) => (
        <span key={d.id} role="tab" aria-selected={value === d.id}>
          <Chip active={value === d.id} onClick={() => onChange(d.id)}>
            <span className="flex items-center gap-1.5">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: STAKE_COLORS[d.stake].color }}
                aria-hidden
              />
              {d.name}
            </span>
          </Chip>
        </span>
      ))}
    </div>
  )
}

export function LeaderboardTable({
  divisionId,
  limit,
  live = true,
  className,
}: {
  divisionId: string
  limit?: number
  live?: boolean
  className?: string
}) {
  const { rows, flash } = useLiveStandings(divisionId, live)
  const shown = limit ? rows.slice(0, limit) : rows

  return (
    <div className={cn('overflow-hidden rounded-2xl border border-border bg-card', className)}>
      <div className="grid grid-cols-[2rem_1fr_3rem_3.5rem] gap-2 border-b border-border px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
        <span>#</span>
        <span>Archer</span>
        <span className="text-right">Thru</span>
        <span className="text-right">Score</span>
      </div>
      <ol>
        {shown.map((r, i) => {
          const flashing = flash?.id === r.id
          return (
            <li
              key={r.id}
              className="grid grid-cols-[2rem_1fr_3rem_3.5rem] items-center gap-2 border-b border-border/50 px-3 py-2.5 transition-colors duration-700 last:border-b-0"
              style={{
                backgroundColor: r.isMe
                  ? 'color-mix(in oklch, var(--primary) 12%, transparent)'
                  : flashing
                    ? 'color-mix(in oklch, var(--gold) 16%, transparent)'
                    : 'transparent',
              }}
              aria-current={r.isMe ? 'true' : undefined}
            >
              <span
                className="font-mono text-[13px] font-bold tabular-nums"
                style={{ color: i < 3 ? 'var(--gold)' : 'var(--muted-foreground)' }}
              >
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-[13px] font-semibold text-foreground">{r.name}</span>
                  {r.isMe && (
                    <span
                      className="rounded px-1 py-px text-[9px] font-bold uppercase"
                      style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
                    >
                      You
                    </span>
                  )}
                </span>
                <span className="block truncate text-[11px] text-muted-foreground">{r.club}</span>
              </span>
              <span className="text-right font-mono text-[12px] tabular-nums text-muted-foreground">
                {r.through}
              </span>
              <span className="text-right font-mono text-[15px] font-bold tabular-nums text-foreground">
                {r.score}
                {flashing && (
                  <span
                    className="block animate-in text-[10px] font-bold fade-in slide-in-from-bottom-1"
                    style={{ color: 'var(--gold)' }}
                  >
                    +{flash!.pts}
                  </span>
                )}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/** Tabs per division plus the live table. */
export function DivisionLeaderboard({
  initialDivision = divisionById(ARCHERS.find((a) => a.id === ME_ID)!.divisionId).id,
  limit,
}: {
  initialDivision?: string
  limit?: number
}) {
  const [division, setDivision] = useState(initialDivision)
  return (
    <div>
      <DivisionTabs value={division} onChange={setDivision} />
      <LeaderboardTable divisionId={division} limit={limit} className="mt-3" />
    </div>
  )
}
