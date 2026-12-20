'use client'

import type { ReactNode } from 'react'
import { ClipboardList, Radio, Settings2, Smartphone, Trophy, Users } from 'lucide-react'
import { HOST_CLUB } from '@/lib/tournament'
import { useProto, type HostStage } from '@/hooks/use-prototype'
import { ReplayOverlay } from '@/components/av/replay-player'
import { cn } from '@/lib/utils'

const NAV: { stage: HostStage; label: string; Icon: typeof Users }[] = [
  { stage: 'create', label: 'Create tournament', Icon: Settings2 },
  { stage: 'registrations', label: 'Registrations', Icon: Users },
  { stage: 'live', label: 'Live control', Icon: Radio },
  { stage: 'results', label: 'Results', Icon: Trophy },
]

/**
 * The organizer console. Setup, registrations and live control are desk work,
 * so they get a wide layout outside the phone frame. Replays open as a modal
 * inside it, which is where a host overrides a score.
 */
export function DesktopFrame({ children }: { children: ReactNode }) {
  const { hostStage, setHostStage, flags } = useProto()
  const open = flags.filter((f) => f.status === 'open').length

  return (
    <div className="relative flex h-[780px] min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-xl">
      <div className="flex shrink-0 items-center gap-3 border-b border-border bg-card px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden>
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
        </span>
        <span className="mx-auto flex-1 truncate rounded-md bg-secondary px-3 py-1 text-center font-mono text-[11px] text-muted-foreground">
          app.arrowvision.com/host/tomahawk
        </span>
      </div>

      <div className="flex min-h-0 flex-1">
        <nav aria-label="Host console" className="flex w-52 shrink-0 flex-col gap-1 border-r border-border bg-card/50 p-3">
          <p className="truncate px-2 pb-2 pt-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            {HOST_CLUB.name}
          </p>
          {NAV.map(({ stage, label, Icon }) => {
            const active = hostStage === stage
            return (
              <button
                key={stage}
                type="button"
                onClick={() => setHostStage(stage)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-semibold transition-colors',
                  active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
                style={{ backgroundColor: active ? 'var(--secondary)' : 'transparent' }}
              >
                <Icon className="size-4" />
                <span className="flex-1">{label}</span>
                {stage === 'live' && open > 0 && (
                  <span
                    className="rounded-full px-1.5 py-px font-mono text-[10px] font-bold"
                    style={{ backgroundColor: 'var(--destructive)', color: 'var(--background)' }}
                  >
                    {open}
                  </span>
                )}
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => setHostStage('dashboard')}
            className="mt-auto flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12px] font-medium text-muted-foreground hover:text-foreground"
          >
            <Smartphone className="size-4" />
            Mobile host home
          </button>
        </nav>

        <div className="min-w-0 flex-1 overflow-y-auto">{children}</div>
      </div>

      <ReplayOverlay variant="desktop" />
    </div>
  )
}

export function PageHeader({
  eyebrow,
  title,
  right,
}: {
  eyebrow?: string
  title: string
  right?: ReactNode
}) {
  return (
    <header className="flex items-end justify-between gap-4 border-b border-border px-6 pb-4 pt-6">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{eyebrow}</p>
        )}
        <h1 className="text-2xl font-semibold leading-tight text-balance text-foreground">{title}</h1>
      </div>
      {right}
    </header>
  )
}

export function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'destructive' | 'gold' }) {
  return (
    <div className="rounded-2xl border border-border bg-card px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p
        className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-foreground"
        style={{ color: tone ? `var(--${tone})` : undefined }}
      >
        {value}
      </p>
      {sub && <p className="text-[12px] text-muted-foreground">{sub}</p>}
    </div>
  )
}

export function ClipboardBadge() {
  return <ClipboardList className="size-4" />
}
