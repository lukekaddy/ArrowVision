'use client'

import { useMemo, useState } from 'react'
import { Calendar, MapPin, Search, SlidersHorizontal, Target, X } from 'lucide-react'
import { DIVISIONS } from '@/lib/tournament'
import {
  RULE_LABELS,
  TOURNAMENTS,
  daysFromToday,
  type RuleSetId,
  type TournamentInfo,
} from '@/lib/arrowvision'
import { useProto } from '@/hooks/use-prototype'
import { BackHeader, Chip } from '@/components/screen'

type DateFilter = 'any' | '30' | '90'
type DistanceFilter = 'any' | '25' | '50' | '100'

const RULE_OPTIONS: { id: 'all' | RuleSetId; label: string }[] = [
  { id: 'all', label: 'All rules' },
  { id: 'ibo', label: 'IBO' },
  { id: 'asa', label: 'ASA' },
  { id: 'custom', label: 'Custom' },
]

export function FindTournaments() {
  const { setArcherStage, openTournament, registeredIds } = useProto()
  const [query, setQuery] = useState('')
  const [rules, setRules] = useState<'all' | RuleSetId>('all')
  const [date, setDate] = useState<DateFilter>('any')
  const [distance, setDistance] = useState<DistanceFilter>('any')
  const [division, setDivision] = useState('all')
  const [moreOpen, setMoreOpen] = useState(false)

  const activeExtra = [date !== 'any', distance !== 'any', division !== 'all'].filter(Boolean).length

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return TOURNAMENTS.filter((t) => {
      if (q && !`${t.name} ${t.location}`.toLowerCase().includes(q)) return false
      if (rules !== 'all' && t.ruleSet !== rules) return false
      if (date !== 'any' && daysFromToday(t.dateISO) > Number(date)) return false
      if (distance !== 'any' && t.distanceMi > Number(distance)) return false
      if (division !== 'all' && !t.divisionIds.includes(division)) return false
      return true
    }).sort((a, b) => a.dateISO.localeCompare(b.dateISO))
  }, [query, rules, date, distance, division])

  const clear = () => {
    setQuery('')
    setRules('all')
    setDate('any')
    setDistance('any')
    setDivision('all')
  }

  return (
    <div className="flex h-full flex-col">
      <BackHeader eyebrow="Archer" title="Find tournaments" onBack={() => setArcherStage('home')} />

      <div className="border-b border-border px-4 pb-3 pt-3">
        <div className="flex gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Search tournaments</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Name or location"
              className="h-11 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-[14px] text-foreground placeholder:text-muted-foreground"
            />
          </label>
          <button
            type="button"
            onClick={() => setMoreOpen((o) => !o)}
            aria-expanded={moreOpen}
            aria-label="More filters"
            className="relative flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground"
          >
            <SlidersHorizontal className="size-4" />
            {activeExtra > 0 && (
              <span
                className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full text-[10px] font-bold"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
              >
                {activeExtra}
              </span>
            )}
          </button>
        </div>

        <div className="mt-2.5 flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
          {RULE_OPTIONS.map((o) => (
            <Chip key={o.id} active={rules === o.id} onClick={() => setRules(o.id)}>
              {o.label}
            </Chip>
          ))}
        </div>

        {moreOpen && (
          <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-border bg-card p-3">
            <FilterGroup label="Date">
              <Chip active={date === 'any'} onClick={() => setDate('any')}>Any date</Chip>
              <Chip active={date === '30'} onClick={() => setDate('30')}>Next 30 days</Chip>
              <Chip active={date === '90'} onClick={() => setDate('90')}>Next 3 months</Chip>
            </FilterGroup>
            <FilterGroup label="Distance from you">
              <Chip active={distance === 'any'} onClick={() => setDistance('any')}>Any</Chip>
              <Chip active={distance === '25'} onClick={() => setDistance('25')}>25 mi</Chip>
              <Chip active={distance === '50'} onClick={() => setDistance('50')}>50 mi</Chip>
              <Chip active={distance === '100'} onClick={() => setDistance('100')}>100 mi</Chip>
            </FilterGroup>
            <FilterGroup label="Division">
              <Chip active={division === 'all'} onClick={() => setDivision('all')}>All</Chip>
              {DIVISIONS.map((d) => (
                <Chip key={d.id} active={division === d.id} onClick={() => setDivision(d.id)}>
                  {d.name}
                </Chip>
              ))}
            </FilterGroup>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6 pt-3">
        <p className="mb-2 text-[12px] font-medium text-muted-foreground">
          {results.length} {results.length === 1 ? 'tournament' : 'tournaments'}
        </p>
        {results.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-4 py-10 text-center">
            <p className="text-[14px] font-semibold text-foreground">Nothing matches those filters</p>
            <button
              type="button"
              onClick={clear}
              className="flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-2 text-[12px] font-semibold text-secondary-foreground"
            >
              <X className="size-3.5" />
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {results.map((t) => (
              <li key={t.id}>
                <ResultCard
                  t={t}
                  registered={registeredIds.includes(t.id)}
                  onOpen={() => openTournament(t.id, 'find')}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}

function ResultCard({
  t,
  registered,
  onOpen,
}: {
  t: TournamentInfo
  registered: boolean
  onOpen: () => void
}) {
  const spots = t.capacity - t.registered
  const days = daysFromToday(t.dateISO)
  const [month, day] = t.dateLabel.replace(',', '').split(' ')
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full gap-3 rounded-2xl border border-border bg-card p-3 text-left transition-colors hover:bg-secondary/50"
    >
      <span className="flex w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-secondary py-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
          {month}
        </span>
        <span className="font-mono text-xl font-bold leading-none text-foreground">{day}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className="text-[14px] font-semibold leading-snug text-foreground">{t.name}</span>
          {days === 0 && (
            <span
              className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
              style={{ color: 'var(--gold)', backgroundColor: 'color-mix(in oklch, var(--gold) 16%, transparent)' }}
            >
              Today
            </span>
          )}
        </span>
        <span className="mt-1 flex items-center gap-1 text-[12px] text-muted-foreground">
          <MapPin className="size-3 shrink-0" />
          <span className="truncate">{t.location.split(' — ')[1] ?? t.location}</span>
          <span>· {t.distanceMi} mi</span>
        </span>
        <span className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-secondary-foreground">
            {RULE_LABELS[t.ruleSet]}
          </span>
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Target className="size-3" />
            {t.targets} targets
          </span>
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Calendar className="size-3" />${t.entryFee}
          </span>
          <span
            className="ml-auto text-[11px] font-semibold"
            style={{
              color: registered ? 'var(--success)' : spots <= 5 ? 'var(--destructive)' : 'var(--muted-foreground)',
            }}
          >
            {registered ? 'Registered' : spots === 0 ? 'Full' : `${spots} ${spots === 1 ? 'spot' : 'spots'} left`}
          </span>
        </span>
      </span>
    </button>
  )
}
