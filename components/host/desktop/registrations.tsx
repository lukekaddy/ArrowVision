'use client'

import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { DIVISIONS, STAKE_COLORS, divisionById } from '@/lib/tournament'
import { FIELD, TOURNAMENTS, className as classLabel } from '@/lib/arrowvision'
import { Chip } from '@/components/screen'
import { PageHeader, Stat } from '@/components/host/desktop/desktop-frame'

const PAY_STYLE = {
  paid: { label: 'Paid', color: 'var(--success)' },
  pending: { label: 'Pending', color: 'var(--gold)' },
  comped: { label: 'Comped', color: 'var(--muted-foreground)' },
} as const

export function Registrations() {
  const t = TOURNAMENTS[0]
  const [division, setDivision] = useState<string>('all')
  const [query, setQuery] = useState('')

  const rows = useMemo(
    () =>
      FIELD.filter((a) => division === 'all' || a.divisionId === division).filter(
        (a) => !query || `${a.name} ${a.club}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [division, query],
  )
  const pending = FIELD.filter((a) => a.paid === 'pending').length

  return (
    <div>
      <PageHeader eyebrow={t.name} title="Registrations" />
      <div className="flex flex-col gap-5 px-6 py-5">
        <div className="grid grid-cols-4 gap-3">
          <Stat label="Registered" value={String(t.registered)} sub={`of ${t.capacity} spots`} />
          <Stat label="Spots left" value={String(t.capacity - t.registered)} />
          <Stat label="Entry revenue" value={`$${t.registered * t.entryFee}`} sub={`$${t.entryFee} per archer`} />
          <Stat label="Unpaid" value={String(pending)} tone={pending ? 'gold' : undefined} sub="in this table" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Chip active={division === 'all'} onClick={() => setDivision('all')}>
            All divisions · {FIELD.length}
          </Chip>
          {DIVISIONS.map((d) => (
            <Chip key={d.id} active={division === d.id} onClick={() => setDivision(d.id)}>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ backgroundColor: STAKE_COLORS[d.stake].color }} aria-hidden />
                {d.name} · {FIELD.filter((a) => a.divisionId === d.id).length}
              </span>
            </Chip>
          ))}
          <label className="relative ml-auto">
            <span className="sr-only">Search registrations</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search archer or club"
              className="h-9 w-60 rounded-full border border-border bg-card pl-9 pr-3 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
            />
          </label>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-border text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-2.5">Archer</th>
                <th className="px-3 py-2.5">Club</th>
                <th className="px-3 py-2.5">Division</th>
                <th className="px-3 py-2.5">Class</th>
                <th className="px-3 py-2.5">Registered</th>
                <th className="px-3 py-2.5">Payment</th>
                <th className="px-4 py-2.5 text-right">Group</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => {
                const d = divisionById(a.divisionId)
                const pay = PAY_STYLE[a.paid]
                return (
                  <tr key={a.id} className="border-b border-border/50 last:border-b-0">
                    <td className="px-4 py-2.5 font-semibold text-foreground">{a.name}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{a.club}</td>
                    <td className="px-3 py-2.5">
                      <span className="flex items-center gap-1.5 text-foreground">
                        <span className="size-2 rounded-full" style={{ backgroundColor: STAKE_COLORS[d.stake].color }} aria-hidden />
                        {d.name}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground">{classLabel(a.classId)}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{a.registeredOn}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                        style={{ color: pay.color, backgroundColor: `color-mix(in oklch, ${pay.color} 16%, transparent)` }}
                      >
                        {pay.label}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">{a.group}</td>
                  </tr>
                )
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                    No one matches those filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
