'use client'

import { ArrowRight, Calendar, ChevronRight, MapPin, Search, Trophy } from 'lucide-react'
import {
  ARCHER_TOURNAMENTS,
  GROUP,
  ME_ID,
  TOURNAMENT,
  archerById,
  stakeFor,
} from '@/lib/tournament'
import { useProto } from '@/hooks/use-prototype'
import { AccountMenu } from '@/components/account-menu'
import { HomeSection, LivePill, ordinal } from '@/components/home-parts'

/** The archer's home: what's on today, what's coming, how past shoots went. */
export function ArcherHome() {
  const { setArcherStage, groupFormed, startTarget, openTournament } = useProto()
  const me = archerById(ME_ID)
  const stake = stakeFor(ME_ID)

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between gap-3 px-4 pb-3 pt-5">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-muted-foreground">Good morning</p>
          <h1 className="truncate text-[22px] font-semibold leading-tight text-foreground">
            {me.firstName}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setArcherStage('find')}
            aria-label="Find tournaments"
            className="flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground"
          >
            <Search className="size-4" />
          </button>
          <AccountMenu />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {/* Live — the single most important thing on the screen. */}
        <section
          aria-label="Live now"
          className="rounded-3xl border p-4"
          style={{
            borderColor: 'color-mix(in oklch, var(--gold) 45%, transparent)',
            backgroundColor: 'color-mix(in oklch, var(--gold) 7%, var(--card))',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <LivePill label="Today" />
            <span className="font-mono text-[11px] font-semibold text-muted-foreground">
              {TOURNAMENT.startTime} start
            </span>
          </div>
          <h2 className="mt-2.5 text-[20px] font-semibold leading-tight text-balance text-foreground">
            {TOURNAMENT.name}
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-[12px] text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">{TOURNAMENT.location}</span>
          </p>

          <div className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-2xl bg-border">
            <Stat label="Group" value={String(GROUP.number)} />
            <Stat label="Start" value={`T${startTarget}`} />
            <Stat
              label="Stake"
              value={stake.label}
              swatch={stake.color}
            />
          </div>

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setArcherStage(groupFormed ? 'lobby' : 'group')}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl text-[14px] font-bold"
              style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
            >
              {groupFormed ? 'Go to my group' : 'Set up my group'}
              <ArrowRight className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setArcherStage('leaderboard')}
              aria-label="Leaderboard"
              className="flex h-12 items-center gap-1.5 rounded-2xl border border-border px-3.5 text-[13px] font-semibold text-foreground"
            >
              <Trophy className="size-4" />
              Board
            </button>
            <button
              type="button"
              onClick={() => openTournament('tomahawk', 'home')}
              className="h-12 rounded-2xl border border-border px-3.5 text-[13px] font-semibold text-foreground"
            >
              Details
            </button>
          </div>
        </section>

        <HomeSection title="Upcoming" count={ARCHER_TOURNAMENTS.upcoming.length}>
          {ARCHER_TOURNAMENTS.upcoming.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => openTournament(t.id, 'home')}
              className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card px-3.5 py-3 text-left"
            >
              <DateBlock date={t.date} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-foreground">
                  {t.name}
                </span>
                <span className="mt-0.5 block truncate text-[12px] text-muted-foreground">
                  {t.location} · {t.targets} targets
                </span>
                <span className="mt-1.5 block">
                  {t.status === 'registered' ? (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                      style={{
                        color: 'var(--success)',
                        backgroundColor: 'color-mix(in oklch, var(--success) 16%, transparent)',
                      }}
                    >
                      Registered · {t.division}
                    </span>
                  ) : (
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                      Open · {t.spotsLeft} {t.spotsLeft === 1 ? 'spot' : 'spots'} left
                    </span>
                  )}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </button>
          ))}
        </HomeSection>

        <HomeSection title="Past results" count={ARCHER_TOURNAMENTS.past.length}>
          {ARCHER_TOURNAMENTS.past.map((t) => (
            <div
              key={t.id}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card px-3.5 py-3"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-foreground">
                  {t.name}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted-foreground">
                  <Calendar className="size-3.5 shrink-0" />
                  {t.date} · {t.division}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end">
                <span className="font-mono text-[17px] font-bold leading-none tabular-nums text-foreground">
                  {t.score}
                  <span className="text-[11px] font-medium text-muted-foreground">
                    /{t.maxScore}
                  </span>
                </span>
                <span
                  className="mt-1 text-[11px] font-semibold"
                  style={{ color: t.place <= 3 ? 'var(--gold)' : 'var(--muted-foreground)' }}
                >
                  {ordinal(t.place)} of {t.divisionSize}
                </span>
              </span>
            </div>
          ))}
        </HomeSection>
      </div>
    </div>
  )
}

function Stat({ label, value, swatch }: { label: string; value: string; swatch?: string }) {
  return (
    <div className="flex flex-col gap-0.5 bg-card px-3 py-2.5">
      <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="flex items-center gap-1.5 font-mono text-[15px] font-bold text-foreground">
        {swatch && (
          <span className="size-2.5 rounded-full" style={{ backgroundColor: swatch }} aria-hidden />
        )}
        {value}
      </span>
    </div>
  )
}

/** "Jan 10, 2027" → a calendar tile. */
function DateBlock({ date }: { date: string }) {
  const [month, day] = date.replace(',', '').split(' ')
  return (
    <span className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-secondary">
      <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
        {month}
      </span>
      <span className="font-mono text-[17px] font-bold leading-none text-foreground">{day}</span>
    </span>
  )
}
