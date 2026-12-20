'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, Check, Pencil } from 'lucide-react'
import { DIVISIONS, STAKE_COLORS } from '@/lib/tournament'
import {
  FIELD,
  LIVE_GROUPS,
  TOURNAMENTS,
  archerName,
  courseFor,
  flagShot,
  groupCurrentTarget,
  type FlagItem,
} from '@/lib/arrowvision'
import { useProto } from '@/hooks/use-prototype'
import { CourseMap, PinCallout, type MapMarker } from '@/components/av/course-map'
import { LeaderboardTable } from '@/components/av/leaderboard'
import { ConfidenceBadge, ScoreChip, ShotThumb } from '@/components/av/shot-parts'
import { LivePill } from '@/components/home-parts'
import { PageHeader, Stat } from '@/components/host/desktop/desktop-frame'

export function LiveControl() {
  const { flags, currentTarget } = useProto()
  const t = TOURNAMENTS[0]
  const course = useMemo(() => courseFor(t.id, t.targets), [t])
  const [selectedGroup, setSelectedGroup] = useState(12)
  const [pin, setPin] = useState<number | null>(null)

  const openFlags = flags.filter((f) => f.status === 'open')
  const flaggedGroups = new Set(openFlags.map((f) => f.groupNumber))
  const onCourse = LIVE_GROUPS.filter((g) => g.progress < t.targets)

  const markers: MapMarker[] = onCourse.map((g) => ({
    target: g.number === 12 ? currentTarget : (groupCurrentTarget(g) ?? 1),
    label: String(g.number),
    tone: flaggedGroups.has(g.number) ? 'destructive' : g.number === 12 ? 'primary' : 'gold',
  }))

  const group = LIVE_GROUPS.find((g) => g.number === selectedGroup)!
  const groupTarget = group.number === 12 ? currentTarget : groupCurrentTarget(group)

  return (
    <div>
      <PageHeader eyebrow={t.name} title="Live control" right={<LivePill label="On course" />} />
      <div className="flex gap-5 px-6 py-5">
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Groups on course" value={String(onCourse.length)} sub={`${LIVE_GROUPS.length - onCourse.length} cards in`} />
            <Stat label="Archers checked in" value={String(t.registered - 7)} sub={`of ${t.registered}`} />
            <Stat label="Flagged scores" value={String(openFlags.length)} tone={openFlags.length ? 'destructive' : undefined} sub="need a decision" />
          </div>

          <section aria-label="Course map" className="rounded-2xl border border-border bg-card p-3">
            <div className="mb-2 flex items-center justify-between px-1">
              <h2 className="text-[13px] font-semibold text-foreground">Where every group is</h2>
              <span className="text-[11px] text-muted-foreground">Red = has a flagged score · Blue = Group 12</span>
            </div>
            <CourseMap course={course} markers={markers} selected={pin} onSelect={setPin} />
            {pin ? <PinCallout target={course.find((c) => c.number === pin)} /> : null}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {onCourse.map((g) => (
                <button
                  key={g.number}
                  type="button"
                  onClick={() => setSelectedGroup(g.number)}
                  aria-pressed={selectedGroup === g.number}
                  className="rounded-full border px-2.5 py-1 font-mono text-[11px] font-bold"
                  style={{
                    borderColor: selectedGroup === g.number ? 'var(--primary)' : 'var(--border)',
                    color: flaggedGroups.has(g.number) ? 'var(--destructive)' : 'var(--foreground)',
                  }}
                >
                  G{g.number}
                </button>
              ))}
            </div>
            <div className="mt-2 rounded-xl bg-secondary/60 px-3.5 py-2.5 text-[12px]">
              <p className="font-semibold text-foreground">
                Group {group.number}
                {groupTarget ? ` · on target ${groupTarget}` : ' · card submitted'}
              </p>
              <p className="mt-0.5 text-muted-foreground">
                {group.archerIds.map((id) => archerName(id)).join(', ') || 'No archers'} · started on {group.startTarget}
              </p>
            </div>
          </section>

          <section aria-label="Live leaderboards">
            <h2 className="mb-2 text-[13px] font-semibold text-foreground">Live leaderboards</h2>
            <div className="grid grid-cols-2 gap-3">
              {DIVISIONS.map((d) => (
                <div key={d.id}>
                  <p className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                    <span className="size-2 rounded-full" style={{ backgroundColor: STAKE_COLORS[d.stake].color }} aria-hidden />
                    {d.name}
                    <span className="font-normal text-muted-foreground">
                      · {FIELD.filter((a) => a.divisionId === d.id).length} archers
                    </span>
                  </p>
                  <LeaderboardTable divisionId={d.id} limit={5} />
                </div>
              ))}
            </div>
          </section>
        </div>

        <FlagQueue />
      </div>
    </div>
  )
}

function FlagQueue() {
  const { flags } = useProto()
  const open = flags.filter((f) => f.status === 'open')
  const done = flags.filter((f) => f.status !== 'open')

  return (
    <aside aria-label="Flagged scores" className="w-[340px] shrink-0">
      <div className="sticky top-0">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
          <AlertTriangle className="size-4" style={{ color: 'var(--destructive)' }} />
          Flagged scores
          <span className="font-mono text-muted-foreground">{open.length}</span>
        </h2>
        <p className="mt-0.5 text-[12px] text-muted-foreground">
          Disputed or low-confidence camera scores. Watch the clip, then accept or override.
        </p>
        <ul className="mt-3 flex flex-col gap-2.5">
          {open.map((f) => (
            <FlagCard key={f.id} flag={f} />
          ))}
          {open.length === 0 && (
            <li className="rounded-2xl border border-dashed border-border px-4 py-6 text-center text-[13px] text-muted-foreground">
              Queue is clear.
            </li>
          )}
        </ul>
        {done.length > 0 && (
          <>
            <h3 className="mb-1.5 mt-5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Resolved</h3>
            <ul className="flex flex-col gap-1.5">
              {done.map((f) => (
                <li key={f.id} className="flex items-center gap-2 rounded-xl bg-secondary/50 px-3 py-2 text-[12px]">
                  <Check className="size-3.5 shrink-0" style={{ color: 'var(--success)' }} />
                  <span className="min-w-0 flex-1 truncate text-foreground">
                    {archerName(f.archerId)} · T{f.target}
                  </span>
                  <span className="text-muted-foreground">{f.status === 'accepted' ? 'Accepted' : 'Overridden'}</span>
                  <ScoreChip score={f.resolvedScore ?? f.suggested} missed={(f.resolvedScore ?? f.suggested) === 0} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </aside>
  )
}

function FlagCard({ flag }: { flag: FlagItem }) {
  const { openReplay, acceptFlag } = useProto()
  const shot = useMemo(() => flagShot(flag), [flag])

  return (
    <li className="rounded-2xl border border-border bg-card p-3">
      <div className="flex gap-3">
        <ShotThumb shot={shot} size={64} onClick={() => openReplay(shot)} label={`Replay ${archerName(flag.archerId)} target ${flag.target}`} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-foreground">{archerName(flag.archerId)}</p>
          <p className="text-[11px] text-muted-foreground">
            Group {flag.groupNumber} · Target {flag.target}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
              style={{
                color: flag.kind === 'disputed' ? 'var(--destructive)' : 'var(--gold)',
                backgroundColor: `color-mix(in oklch, ${flag.kind === 'disputed' ? 'var(--destructive)' : 'var(--gold)'} 16%, transparent)`,
              }}
            >
              {flag.kind === 'disputed' ? 'Disputed' : 'Low confidence'}
            </span>
            <ScoreChip score={flag.suggested} missed={flag.suggested === 0} />
            <ConfidenceBadge confidence={flag.confidence} />
          </div>
        </div>
      </div>
      <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{flag.note}</p>
      <div className="mt-2.5 flex gap-2">
        <button
          type="button"
          onClick={() => acceptFlag(flag.id)}
          className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl text-[13px] font-bold"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
        >
          <Check className="size-4" />
          Accept
        </button>
        <button
          type="button"
          onClick={() => openReplay(shot, true)}
          className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-card text-[13px] font-semibold text-foreground"
        >
          <Pencil className="size-3.5" />
          Override
        </button>
      </div>
    </li>
  )
}
