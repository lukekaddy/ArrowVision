'use client'

import { useState } from 'react'
import { ArrowRight, Calendar, Check, MapPin, RotateCcw, Target, Ticket } from 'lucide-react'
import { DIVISIONS, STAKE_COLORS } from '@/lib/tournament'
import { RULE_LABELS, courseFor, tournamentById } from '@/lib/arrowvision'
import { useProto } from '@/hooks/use-prototype'
import { BackHeader, PrimaryButton, Screen } from '@/components/screen'
import { CourseMap, PinCallout } from '@/components/av/course-map'

/** Public tournament page — everything an archer wants to know before committing. */
export function TournamentDetail() {
  const {
    tournamentId,
    tournamentBack,
    setArcherStage,
    setRegStep,
    registeredIds,
    arrowsPerTarget,
    mulligans,
  } = useProto()
  const t = tournamentById(tournamentId)
  const live = t.id === 'tomahawk'
  const apt = live ? arrowsPerTarget : t.arrowsPerTarget
  const mull = live ? mulligans : t.mulligans
  const course = courseFor(t.id, t.targets)
  const [selected, setSelected] = useState<number | null>(1)
  const registered = registeredIds.includes(t.id)
  const spots = t.capacity - t.registered

  return (
    <div className="flex h-full flex-col">
      <BackHeader
        eyebrow={RULE_LABELS[t.ruleSet] + ' rules'}
        title={t.name}
        onBack={() => setArcherStage(tournamentBack)}
      />
      <div className="min-h-0 flex-1">
        <Screen
          footer={
            registered ? (
              <div
                className="flex h-14 items-center justify-center gap-2 rounded-2xl text-[14px] font-bold"
                style={{
                  color: 'var(--success)',
                  backgroundColor: 'color-mix(in oklch, var(--success) 14%, transparent)',
                }}
              >
                <Check className="size-4" />
                You&apos;re registered
              </div>
            ) : spots === 0 ? (
              <div className="flex h-14 items-center justify-center rounded-2xl bg-secondary text-[14px] font-bold text-muted-foreground">
                Tournament is full
              </div>
            ) : (
              <PrimaryButton
                onClick={() => {
                  setRegStep('choose')
                  setArcherStage('register')
                }}
              >
                Register · ${t.entryFee}
                <ArrowRight className="size-4" />
              </PrimaryButton>
            )
          }
        >
          <p className="text-[13px] leading-relaxed text-muted-foreground">{t.blurb}</p>

          <div className="mt-3 flex flex-col gap-2.5 rounded-3xl border border-border bg-card p-4">
            <Fact Icon={Calendar} label={`${t.dateLabel} · ${t.startTime} start`} />
            <Fact Icon={MapPin} label={`${t.location} · ${t.distanceMi} mi away`} />
            <Fact
              Icon={Target}
              label={`${t.targets} targets · ${apt} ${apt === 1 ? 'arrow' : 'arrows'} each · ${t.yardage} yardage`}
            />
            <Fact Icon={Ticket} label={`$${t.entryFee} entry`} />
          </div>

          <Section title="Course map">
            <CourseMap course={course} selected={selected} onSelect={setSelected} />
            <PinCallout target={course.find((c) => c.number === selected)} />
          </Section>

          <Section title="Spots">
            <div className="flex items-baseline justify-between">
              <span className="text-[13px] font-semibold text-foreground">
                {spots === 0 ? 'Full' : `${spots} ${spots === 1 ? 'spot' : 'spots'} left`}
              </span>
              <span className="font-mono text-[12px] text-muted-foreground">
                {t.registered} / {t.capacity}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={t.registered} aria-valuemax={t.capacity}>
              <div
                className="h-full rounded-full"
                style={{
                  width: `${(t.registered / t.capacity) * 100}%`,
                  backgroundColor: spots <= 5 ? 'var(--destructive)' : 'var(--primary)',
                }}
              />
            </div>
          </Section>

          <Section title="Divisions">
            <div className="flex flex-wrap gap-1.5">
              {DIVISIONS.filter((d) => t.divisionIds.includes(d.id)).map((d) => (
                <span key={d.id} className="flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1">
                  <span className="size-2 rounded-full" style={{ backgroundColor: STAKE_COLORS[d.stake].color }} aria-hidden />
                  <span className="text-[12px] font-medium text-secondary-foreground">{d.name}</span>
                </span>
              ))}
            </div>
          </Section>

          <Section title="Scoring rules">
            <p className="text-[13px] text-muted-foreground">
              {RULE_LABELS[t.ruleSet]} · {apt} {apt === 1 ? 'arrow' : 'arrows'} per target
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {t.rings.map((r) => (
                <span key={r} className="min-w-10 rounded-lg bg-secondary px-2.5 py-1.5 text-center font-mono text-[13px] font-bold text-foreground">
                  {r === 0 ? 'M' : r}
                </span>
              ))}
            </div>
          </Section>

          <Section title="Mulligan policy">
            <div className="flex items-start gap-2.5">
              <RotateCcw className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <p className="text-[13px] leading-relaxed text-foreground">
                {mull.allowed
                  ? `${mull.perRound} per round. Re-shoot an arrow; the first shot stays on the record, marked replaced.`
                  : 'No mulligans. Every arrow counts.'}
              </p>
            </div>
          </Section>
        </Screen>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-3 rounded-3xl border border-border bg-card p-4">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{title}</p>
      {children}
    </div>
  )
}

function Fact({ Icon, label }: { Icon: typeof Calendar; label: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <span className="text-[13px] font-medium text-foreground">{label}</span>
    </div>
  )
}
