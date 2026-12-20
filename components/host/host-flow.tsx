'use client'

import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Plus,
  Share2,
  Users,
} from 'lucide-react'
import { AccountMenu } from '@/components/account-menu'
import { HomeSection, LivePill } from '@/components/home-parts'
import { HOST_CLUB, HOST_LIVE, HOST_TOURNAMENTS, TOURNAMENT } from '@/lib/tournament'
import { useProto } from '@/hooks/use-prototype'

/** The organizer's side: list what I run, set one up, publish it. */
export function HostFlow() {
  const { hostStage } = useProto()
  if (hostStage === 'published') return <Published />
  return <Dashboard />
}

function Dashboard() {
  const { setHostStage } = useProto()
  const progress = HOST_LIVE.groupsSubmitted / HOST_LIVE.groupsOnCourse

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between gap-3 px-4 pb-3 pt-5">
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium text-muted-foreground">
            {HOST_CLUB.name}
          </p>
          <h1 className="text-[22px] font-semibold leading-tight text-foreground">
            Your tournaments
          </h1>
        </div>
        <AccountMenu />
      </header>

      <div className="flex-1 overflow-y-auto px-4 pb-6">
        <section
          aria-label="Live now"
          className="rounded-3xl border p-4"
          style={{
            borderColor: 'color-mix(in oklch, var(--gold) 45%, transparent)',
            backgroundColor: 'color-mix(in oklch, var(--gold) 7%, var(--card))',
          }}
        >
          <LivePill label="On course" />
          <h2 className="mt-2.5 text-[20px] font-semibold leading-tight text-balance text-foreground">
            {TOURNAMENT.name}
          </h2>

          <div className="mt-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[12px] font-semibold text-foreground">Cards submitted</span>
              <span className="font-mono text-[13px] font-bold tabular-nums text-foreground">
                {HOST_LIVE.groupsSubmitted}
                <span className="text-muted-foreground">/{HOST_LIVE.groupsOnCourse} groups</span>
              </span>
            </div>
            <div
              className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={HOST_LIVE.groupsOnCourse}
              aria-valuenow={HOST_LIVE.groupsSubmitted}
              aria-label="Groups submitted"
            >
              <div
                className="h-full rounded-full"
                style={{ width: `${progress * 100}%`, backgroundColor: 'var(--gold)' }}
              />
            </div>
          </div>

          <div className="mt-3 flex items-center gap-3 text-[12px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <Users className="size-3.5" />
              {HOST_LIVE.archersCheckedIn} checked in
            </span>
            {HOST_LIVE.needsAttention > 0 && (
              <span
                className="flex items-center gap-1 font-semibold"
                style={{ color: 'var(--destructive)' }}
              >
                <AlertTriangle className="size-3.5" />
                {HOST_LIVE.needsAttention} card dispute
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setHostStage('live')}
            className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[14px] font-bold"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
          >
            Open live control
            <ArrowRight className="size-4" />
          </button>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setHostStage('registrations')}
              className="h-10 rounded-xl border border-border text-[12px] font-semibold text-foreground"
            >
              Registrations
            </button>
            <button
              type="button"
              onClick={() => setHostStage('results')}
              className="h-10 rounded-xl border border-border text-[12px] font-semibold text-foreground"
            >
              Results
            </button>
          </div>
        </section>

        <HomeSection
          title="Upcoming"
          count={HOST_TOURNAMENTS.upcoming.length}
        >
          {HOST_TOURNAMENTS.upcoming.map((t) => {
            const published = t.status === 'published'
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setHostStage(published ? 'published' : 'create')}
                className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card px-3.5 py-3 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[14px] font-semibold text-foreground">
                      {t.name}
                    </span>
                    <span
                      className="shrink-0 rounded-full px-1.5 py-px text-[9px] font-bold uppercase tracking-wide"
                      style={{
                        backgroundColor: published
                          ? 'color-mix(in oklch, var(--success) 16%, transparent)'
                          : 'var(--secondary)',
                        color: published ? 'var(--success)' : 'var(--muted-foreground)',
                      }}
                    >
                      {published ? 'Published' : 'Draft'}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[12px] text-muted-foreground">
                    {t.date} · {t.targets} targets
                  </span>
                  <span className="mt-1 block text-[12px] text-muted-foreground">
                    {published ? `${t.registered} registered` : 'Finish setup to publish'}
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </button>
            )
          })}
        </HomeSection>

        <HomeSection title="Past" count={HOST_TOURNAMENTS.past.length}>
          {HOST_TOURNAMENTS.past.map((t) => (
            <div
              key={t.id}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card px-3.5 py-3"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-foreground">
                  {t.name}
                </span>
                <span className="mt-0.5 block text-[12px] text-muted-foreground">
                  {t.date} · {t.targets} targets
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end">
                <span className="font-mono text-[15px] font-bold tabular-nums text-foreground">
                  {t.registered}
                </span>
                <span className="text-[11px] text-muted-foreground">archers</span>
              </span>
            </div>
          ))}
        </HomeSection>
      </div>

      <div className="border-t border-border bg-card/80 px-3 pb-4 pt-3">
        <button
          type="button"
          onClick={() => setHostStage('create')}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-[15px] font-bold"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
        >
          <Plus className="size-4" />
          New tournament
        </button>
      </div>
    </div>
  )
}

export function Choice({
  title,
  help,
  options,
  value,
  onChange,
}: {
  title: string
  help: string
  options: { id: string; label: string; detail: string }[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div>
      <h2 className="text-xl font-semibold leading-tight text-balance text-foreground">
        {title}
      </h2>
      <p className="mt-1.5 text-[13px] leading-relaxed text-pretty text-muted-foreground">
        {help}
      </p>
      <div className="mt-3.5 flex flex-col gap-2">
        {options.map((o) => {
          const active = o.id === value
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => onChange(o.id)}
              aria-pressed={active}
              className="rounded-2xl border-2 px-3.5 py-3 text-left transition-colors"
              style={{
                borderColor: active ? 'var(--primary)' : 'var(--border)',
                backgroundColor: active
                  ? 'color-mix(in oklch, var(--primary) 10%, transparent)'
                  : 'var(--card)',
              }}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-[15px] font-semibold text-foreground">
                  {o.label}
                </span>
                {active && (
                  <span
                    className="flex size-5 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: 'var(--primary)' }}
                  >
                    <Check className="size-3.5" style={{ color: 'var(--background)' }} />
                  </span>
                )}
              </span>
              <span className="mt-1 block text-[12px] leading-relaxed text-muted-foreground">
                {o.detail}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl bg-secondary/50 px-3.5 py-2.5">
      <span className="shrink-0 text-[12px] font-medium text-muted-foreground">
        {label}
      </span>
      <span className="text-right text-[13px] font-semibold text-foreground">{value}</span>
    </div>
  )
}

function Published() {
  const { setHostStage, setRole, setArcherStage } = useProto()
  return (
    <div className="flex h-full flex-col justify-center px-5">
      <span
        className="flex size-14 items-center justify-center rounded-2xl"
        style={{ backgroundColor: 'color-mix(in oklch, var(--success) 18%, transparent)' }}
      >
        <CheckCircle2 className="size-7" style={{ color: 'var(--success)' }} />
      </span>
      <h1 className="mt-3 text-2xl font-semibold leading-tight text-balance text-foreground">
        {TOURNAMENT.name} is live
      </h1>
      <p className="mt-2 text-[13px] leading-relaxed text-pretty text-muted-foreground">
        Archers can register now. Groups form on the range and start at their assigned
        target.
      </p>

      <div className="mt-5 rounded-2xl border border-border bg-card px-4 py-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          Registration link
        </p>
        <p className="mt-1 truncate font-mono text-[13px] text-foreground">
          {TOURNAMENT.registrationLink}
        </p>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {(
          [
            ['registrations', 'Registrations'],
            ['live', 'Live control'],
            ['results', 'Results'],
          ] as const
        ).map(([stage, label]) => (
          <button
            key={stage}
            type="button"
            onClick={() => setHostStage(stage)}
            className="h-10 rounded-xl border border-border bg-card text-[12px] font-semibold text-foreground"
          >
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          setRole('archer')
          setArcherStage('tournament')
        }}
        className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-[15px] font-bold"
        style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
      >
        <Share2 className="size-4" />
        View as an archer
      </button>
      <button
        type="button"
        onClick={() => setHostStage('dashboard')}
        className="mt-2 h-12 w-full rounded-2xl border border-border text-[13px] font-semibold text-foreground"
      >
        Back to dashboard
      </button>
    </div>
  )
}
