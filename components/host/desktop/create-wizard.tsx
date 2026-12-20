'use client'

import { useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, ImagePlus, MapPinOff, Minus, Plus, Wand2, X } from 'lucide-react'
import {
  DIVISIONS,
  STAKE_COLORS,
  type OrderGovernance,
  type ScorekeeperPolicy,
  type StartingTargetPolicy,
  type YardageMode,
} from '@/lib/tournament'
import {
  ANIMALS,
  CLASSES,
  RULE_PRESETS,
  autoPin,
  buildCourse,
  type CourseTarget,
  type RuleSetId,
} from '@/lib/arrowvision'
import { useProto } from '@/hooks/use-prototype'
import { CourseMap } from '@/components/av/course-map'
import { Chip } from '@/components/screen'
import { Choice, ReviewRow } from '@/components/host/host-flow'
import { PageHeader } from '@/components/host/desktop/desktop-frame'
import { cn } from '@/lib/utils'

export const WIZARD_STEPS = [
  'Details',
  'Divisions & classes',
  'Scoring rules',
  'Course & targets',
  'Groups',
  'Review & publish',
] as const

type DraftDivision = { id: string; name: string; stake: keyof typeof STAKE_COLORS; yds: number; enabled: boolean }

type Draft = {
  name: string
  date: string
  time: string
  location: string
  blurb: string
  capacity: number
  fee: number
  divisions: DraftDivision[]
  classes: string[]
  preset: RuleSetId
  rings: number[]
  arrows: 1 | 2
  mulligansAllowed: boolean
  mulligansPerRound: number
  scorekeepers: ScorekeeperPolicy
  yardage: YardageMode
  course: CourseTarget[]
  mapName: string | null
  mapUrl: string | null
  grouping: 'auto' | 'manual'
  groupSize: number
  start: StartingTargetPolicy
  order: OrderGovernance
  manualStarts: Record<number, number>
}

const INITIAL: Draft = {
  name: 'Millfield Fall 3-D Open',
  date: '2027-03-14',
  time: '08:30',
  location: 'Millfield Field Club — Millfield, OH',
  blurb: 'A friendly spring shoot through the river bottoms.',
  capacity: 120,
  fee: 40,
  divisions: DIVISIONS.map((d) => ({ id: d.id, name: d.name, stake: d.stake, yds: d.yds, enabled: true })),
  classes: ['adult', 'senior', 'youth'],
  preset: 'ibo',
  rings: RULE_PRESETS.ibo.rings,
  arrows: 1,
  mulligansAllowed: true,
  mulligansPerRound: 2,
  scorekeepers: 'dual',
  yardage: 'marked',
  course: buildCourse(30, 'draft'),
  mapName: null,
  mapUrl: null,
  grouping: 'auto',
  groupSize: 4,
  start: 'auto',
  order: 'host',
  manualStarts: {},
}

export function CreateWizard() {
  const { wizardStep: step, setWizardStep: setStep, setHostStage } = useProto()
  const [draft, setDraft] = useState<Draft>(INITIAL)
  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }))
  const last = WIZARD_STEPS.length - 1

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        eyebrow={`Step ${step + 1} of ${WIZARD_STEPS.length}`}
        title={WIZARD_STEPS[step]}
        right={
          <button
            type="button"
            onClick={() => setHostStage('dashboard')}
            className="text-[12px] font-semibold text-muted-foreground hover:text-foreground"
          >
            Save draft and exit
          </button>
        }
      />

      <ol className="flex gap-1.5 overflow-x-auto border-b border-border px-6 py-3 [scrollbar-width:none]">
        {WIZARD_STEPS.map((s, i) => (
          <li key={s}>
            <button
              type="button"
              onClick={() => setStep(i)}
              aria-current={i === step ? 'step' : undefined}
              className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap"
              style={{
                borderColor: i === step ? 'var(--primary)' : 'var(--border)',
                color: i === step ? 'var(--primary)' : i < step ? 'var(--foreground)' : 'var(--muted-foreground)',
                backgroundColor: i === step ? 'color-mix(in oklch, var(--primary) 12%, transparent)' : 'transparent',
              }}
            >
              <span
                className="flex size-4 items-center justify-center rounded-full font-mono text-[10px]"
                style={{
                  backgroundColor: i < step ? 'var(--success)' : 'var(--secondary)',
                  color: i < step ? 'var(--background)' : 'inherit',
                }}
              >
                {i < step ? <Check className="size-3" /> : i + 1}
              </span>
              {s}
            </button>
          </li>
        ))}
      </ol>

      <div className="flex-1 px-6 py-6">
        {step === 0 && <DetailsStep draft={draft} patch={patch} />}
        {step === 1 && <DivisionsStep draft={draft} patch={patch} />}
        {step === 2 && <RulesStep draft={draft} patch={patch} />}
        {step === 3 && <CourseStep draft={draft} patch={patch} />}
        {step === 4 && <GroupsStep draft={draft} patch={patch} />}
        {step === 5 && <ReviewStep draft={draft} />}
      </div>

      <footer className="sticky bottom-0 flex items-center justify-between border-t border-border bg-background/95 px-6 py-3 backdrop-blur">
        <button
          type="button"
          onClick={() => (step === 0 ? setHostStage('dashboard') : setStep(step - 1))}
          className="flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-[13px] font-semibold text-foreground"
        >
          <ArrowLeft className="size-4" />
          {step === 0 ? 'Cancel' : 'Back'}
        </button>
        {step === last ? (
          <PublishButton draft={draft} />
        ) : (
          <button
            type="button"
            onClick={() => setStep(step + 1)}
            className="flex h-10 items-center gap-2 rounded-xl px-5 text-[13px] font-bold"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
          >
            Continue
            <ArrowRight className="size-4" />
          </button>
        )}
      </footer>
    </div>
  )
}

type StepProps = { draft: Draft; patch: (p: Partial<Draft>) => void }

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="text-[12px] font-semibold text-foreground">{label}</span>
      <span className="mt-1.5 block">{children}</span>
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  )
}

const inputCls =
  'h-10 w-full rounded-xl border border-border bg-card px-3 text-[14px] text-foreground outline-none placeholder:text-muted-foreground focus:border-primary'

function DetailsStep({ draft, patch }: StepProps) {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-x-5 gap-y-4">
      <div className="col-span-2">
        <Field label="Tournament name">
          <input className={inputCls} value={draft.name} onChange={(e) => patch({ name: e.target.value })} />
        </Field>
      </div>
      <Field label="Date">
        <input type="date" className={inputCls} value={draft.date} onChange={(e) => patch({ date: e.target.value })} />
      </Field>
      <Field label="First group starts">
        <input type="time" className={inputCls} value={draft.time} onChange={(e) => patch({ time: e.target.value })} />
      </Field>
      <div className="col-span-2">
        <Field label="Location">
          <input className={inputCls} value={draft.location} onChange={(e) => patch({ location: e.target.value })} />
        </Field>
      </div>
      <div className="col-span-2">
        <Field label="Description" hint="Shown on the tournament page archers see in Find.">
          <textarea
            rows={3}
            className={cn(inputCls, 'h-auto py-2')}
            value={draft.blurb}
            onChange={(e) => patch({ blurb: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Entry fee (USD)">
        <input type="number" min={0} className={inputCls} value={draft.fee} onChange={(e) => patch({ fee: Number(e.target.value) })} />
      </Field>
      <Field label="Spots available">
        <input type="number" min={1} className={inputCls} value={draft.capacity} onChange={(e) => patch({ capacity: Number(e.target.value) })} />
      </Field>
    </div>
  )
}

function DivisionsStep({ draft, patch }: StepProps) {
  const [name, setName] = useState('')
  const setDivision = (id: string, p: Partial<DraftDivision>) =>
    patch({ divisions: draft.divisions.map((d) => (d.id === id ? { ...d, ...p } : d)) })

  return (
    <div className="grid max-w-4xl grid-cols-[1fr_280px] gap-8">
      <section>
        <h2 className="text-[15px] font-semibold text-foreground">Divisions</h2>
        <p className="mt-0.5 text-[12px] text-muted-foreground">A division decides the stake and yardage an archer shoots from.</p>
        <ul className="mt-3 flex flex-col gap-2">
          {draft.divisions.map((d) => (
            <li
              key={d.id}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3"
              style={{ opacity: d.enabled ? 1 : 0.5 }}
            >
              <input
                type="checkbox"
                checked={d.enabled}
                onChange={(e) => setDivision(d.id, { enabled: e.target.checked })}
                aria-label={`Offer ${d.name}`}
                className="size-4 accent-[var(--primary)]"
              />
              <span className="h-8 w-1.5 rounded-full" style={{ backgroundColor: STAKE_COLORS[d.stake].color }} aria-hidden />
              <span className="flex-1 text-[14px] font-semibold text-foreground">{d.name}</span>
              <span className="text-[12px] text-muted-foreground">{STAKE_COLORS[d.stake].label} stake</span>
              <label className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                <input
                  type="number"
                  min={10}
                  value={d.yds}
                  onChange={(e) => setDivision(d.id, { yds: Number(e.target.value) })}
                  aria-label={`${d.name} max yards`}
                  className="h-8 w-16 rounded-lg border border-border bg-background px-2 text-right font-mono text-[13px] text-foreground"
                />
                yd
              </label>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            patch({
              divisions: [
                ...draft.divisions,
                { id: `custom-${draft.divisions.length}`, name: name.trim(), stake: 'blue', yds: 30, enabled: true },
              ],
            })
            setName('')
          }}
        >
          <input className={inputCls} placeholder="Add a division, e.g. Compound Limited" value={name} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="flex h-10 items-center gap-1.5 rounded-xl border border-border px-4 text-[13px] font-semibold text-foreground">
            <Plus className="size-4" />
            Add
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-[15px] font-semibold text-foreground">Classes</h2>
        <p className="mt-0.5 text-[12px] text-muted-foreground">Age classes score inside each division.</p>
        <div className="mt-3 flex flex-col gap-2">
          {CLASSES.map((c) => {
            const on = draft.classes.includes(c.id)
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => patch({ classes: on ? draft.classes.filter((x) => x !== c.id) : [...draft.classes, c.id] })}
                className="flex items-center justify-between rounded-2xl border-2 px-4 py-3 text-left"
                style={{
                  borderColor: on ? 'var(--primary)' : 'var(--border)',
                  backgroundColor: on ? 'color-mix(in oklch, var(--primary) 10%, transparent)' : 'var(--card)',
                }}
              >
                <span>
                  <span className="block text-[14px] font-semibold text-foreground">{c.name}</span>
                  <span className="text-[12px] text-muted-foreground">{c.note}</span>
                </span>
                {on && <Check className="size-4" style={{ color: 'var(--primary)' }} />}
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function RulesStep({ draft, patch }: StepProps) {
  const [ringInput, setRingInput] = useState('')
  const setRings = (rings: number[]) =>
    patch({ rings: [...new Set(rings)].sort((a, b) => b - a), preset: 'custom' })
  const pickPreset = (id: 'ibo' | 'asa') => patch({ preset: id, rings: RULE_PRESETS[id].rings })

  return (
    <div className="grid max-w-4xl grid-cols-2 gap-8">
      <section className="flex flex-col gap-5">
        <div>
          <h2 className="text-[15px] font-semibold text-foreground">Ring values</h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {(['ibo', 'asa', 'custom'] as const).map((id) => {
              const on = draft.preset === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => (id === 'custom' ? patch({ preset: 'custom' }) : pickPreset(id))}
                  className="rounded-2xl border-2 px-3 py-3 text-left"
                  style={{
                    borderColor: on ? 'var(--primary)' : 'var(--border)',
                    backgroundColor: on ? 'color-mix(in oklch, var(--primary) 10%, transparent)' : 'var(--card)',
                  }}
                >
                  <span className="block text-[14px] font-semibold text-foreground">{id === 'custom' ? 'Custom' : RULE_PRESETS[id].name}</span>
                  <span className="mt-0.5 block font-mono text-[11px] text-muted-foreground">
                    {id === 'custom' ? 'Your own rings' : RULE_PRESETS[id].rings.join(' / ')}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Ring values in play">
            {draft.rings.map((r) => (
              <span key={r} className="flex items-center gap-1 rounded-full bg-secondary py-1 pl-3 pr-1.5 font-mono text-[13px] font-bold text-foreground">
                {r}
                {r !== 0 && (
                  <button
                    type="button"
                    onClick={() => setRings(draft.rings.filter((x) => x !== r))}
                    aria-label={`Remove ring ${r}`}
                    className="flex size-5 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </span>
            ))}
            <form
              className="flex items-center gap-1.5"
              onSubmit={(e) => {
                e.preventDefault()
                const n = Number(ringInput)
                if (!Number.isFinite(n) || n <= 0 || ringInput === '') return
                setRings([...draft.rings, n])
                setRingInput('')
              }}
            >
              <input
                type="number"
                min={1}
                value={ringInput}
                onChange={(e) => setRingInput(e.target.value)}
                placeholder="Add ring"
                aria-label="New ring value"
                className="h-8 w-24 rounded-full border border-border bg-card px-3 font-mono text-[13px] text-foreground"
              />
              <button type="submit" aria-label="Add ring" className="flex size-8 items-center justify-center rounded-full border border-border text-foreground">
                <Plus className="size-4" />
              </button>
            </form>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">0 is always a miss. Editing the values turns the preset into a custom set.</p>
        </div>

        <div>
          <h2 className="text-[15px] font-semibold text-foreground">Arrows per target</h2>
          <div className="mt-2 flex gap-2">
            {([1, 2] as const).map((n) => (
              <Chip key={n} active={draft.arrows === n} onClick={() => patch({ arrows: n })}>
                {n} {n === 1 ? 'arrow' : 'arrows'}
              </Chip>
            ))}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-5">
        <div>
          <h2 className="text-[15px] font-semibold text-foreground">Mulligans</h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            A mulligan lets an archer re-shoot a bad shot. The first shot stays on record, marked as replaced.
          </p>
          <div className="mt-2 flex gap-2">
            <Chip active={draft.mulligansAllowed} onClick={() => patch({ mulligansAllowed: true })}>
              Allowed
            </Chip>
            <Chip active={!draft.mulligansAllowed} onClick={() => patch({ mulligansAllowed: false })}>
              Not allowed
            </Chip>
          </div>
          {draft.mulligansAllowed && (
            <div className="mt-3 flex items-center gap-3">
              <span className="text-[13px] text-foreground">Per archer, per round</span>
              <div className="flex items-center gap-1 rounded-full border border-border bg-card p-1">
                <button
                  type="button"
                  aria-label="Fewer mulligans"
                  onClick={() => patch({ mulligansPerRound: Math.max(1, draft.mulligansPerRound - 1) })}
                  className="flex size-7 items-center justify-center rounded-full bg-secondary text-foreground"
                >
                  <Minus className="size-3.5" />
                </button>
                <span className="w-6 text-center font-mono text-[14px] font-bold text-foreground">{draft.mulligansPerRound}</span>
                <button
                  type="button"
                  aria-label="More mulligans"
                  onClick={() => patch({ mulligansPerRound: Math.min(10, draft.mulligansPerRound + 1) })}
                  className="flex size-7 items-center justify-center rounded-full bg-secondary text-foreground"
                >
                  <Plus className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        <Choice
          title="Scorekeepers per group"
          help="With camera scoring the camera is the primary record. Human cards act as a check."
          options={[
            { id: 'dual', label: 'Two per group', detail: 'Two cards compared after the last target.' },
            { id: 'single', label: 'One per group', detail: 'A single card.' },
            { id: 'group', label: 'Each group decides', detail: 'Chosen in the lobby.' },
          ]}
          value={draft.scorekeepers}
          onChange={(v) => patch({ scorekeepers: v as ScorekeeperPolicy })}
        />
      </section>
    </div>
  )
}

function CourseStep({ draft, patch }: StepProps) {
  const [selected, setSelected] = useState(1)
  const fileRef = useRef<HTMLInputElement>(null)
  const placed = draft.course.filter((t) => t.pin).length

  const updateTarget = (n: number, p: Partial<CourseTarget>) =>
    patch({ course: draft.course.map((t) => (t.number === n ? { ...t, ...p } : t)) })

  const setCount = (count: number) => {
    const next = buildCourse(count, 'draft')
    patch({ course: next })
    setSelected(1)
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_340px] gap-6">
      <section>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-9 items-center gap-2 rounded-xl border border-border bg-card px-3 text-[13px] font-semibold text-foreground"
          >
            <ImagePlus className="size-4" />
            {draft.mapName ? 'Replace map image' : 'Upload course map'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Course map image"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (!f) return
              patch({ mapName: f.name, mapUrl: URL.createObjectURL(f) })
            }}
          />
          {draft.mapName && <span className="truncate text-[12px] text-muted-foreground">{draft.mapName}</span>}
          <button
            type="button"
            onClick={() => patch({ course: draft.course.map((t, i) => ({ ...t, pin: autoPin(i, draft.course.length) })) })}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-[13px] font-semibold text-foreground"
          >
            <Wand2 className="size-4" />
            Auto-place pins
          </button>
          <button
            type="button"
            onClick={() => {
              patch({ course: draft.course.map((t) => ({ ...t, pin: null })) })
              setSelected(1)
            }}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-[13px] font-semibold text-foreground"
          >
            <MapPinOff className="size-4" />
            Clear pins
          </button>
        </div>

        <CourseMap
          course={draft.course}
          selected={selected}
          onSelect={setSelected}
          mapImage={draft.mapUrl}
          onPlace={(pin) => {
            updateTarget(selected, { pin })
            setSelected((s) => Math.min(draft.course.length, s + 1))
          }}
        />
        <p className="mt-2 text-[12px] text-muted-foreground">
          <span className="font-semibold text-foreground">Target {selected}</span> is selected. Click the map to drop its pin; the next target is selected for you.{' '}
          {placed}/{draft.course.length} pins placed.
        </p>
        <div className="mt-4 flex items-center gap-2">
          <span className="text-[12px] font-semibold text-foreground">Targets on course</span>
          {[20, 24, 30, 42].map((n) => (
            <Chip key={n} active={draft.course.length === n} onClick={() => setCount(n)}>
              {n}
            </Chip>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span className="text-[12px] font-semibold text-foreground">Yardage</span>
          <Chip active={draft.yardage === 'marked'} onClick={() => patch({ yardage: 'marked' })}>Marked</Chip>
          <Chip active={draft.yardage === 'unmarked'} onClick={() => patch({ yardage: 'unmarked' })}>Unmarked</Chip>
        </div>
      </section>

      <section aria-label="Targets" className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="grid grid-cols-[2rem_1fr_4rem] gap-2 border-b border-border px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
          <span>#</span>
          <span>Animal</span>
          <span className="text-right">Yards</span>
        </div>
        <ul className="max-h-[520px] overflow-y-auto">
          {draft.course.map((t) => (
            <li
              key={t.number}
              onClick={() => setSelected(t.number)}
              className="grid cursor-pointer grid-cols-[2rem_1fr_4rem] items-center gap-2 border-b border-border/50 px-3 py-1.5"
              style={{ backgroundColor: selected === t.number ? 'color-mix(in oklch, var(--gold) 12%, transparent)' : 'transparent' }}
            >
              <span className="flex items-center gap-1 font-mono text-[12px] font-bold text-foreground">
                {t.number}
                <span
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: t.pin ? 'var(--success)' : 'var(--destructive)' }}
                  title={t.pin ? 'Pin placed' : 'No pin yet'}
                />
              </span>
              <select
                value={t.animal}
                onChange={(e) => updateTarget(t.number, { animal: e.target.value })}
                aria-label={`Target ${t.number} animal`}
                className="h-8 min-w-0 rounded-lg border border-border bg-background px-2 text-[12px] text-foreground"
              >
                {ANIMALS.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
              <input
                type="number"
                min={5}
                value={t.yardage}
                onChange={(e) => updateTarget(t.number, { yardage: Number(e.target.value) })}
                aria-label={`Target ${t.number} yardage`}
                className="h-8 w-full rounded-lg border border-border bg-background px-2 text-right font-mono text-[12px] text-foreground"
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function groupStarts(count: number, groups: number, mode: Draft['grouping'], manual: Record<number, number>) {
  return Array.from({ length: groups }, (_, i) => ({
    number: i + 1,
    start: manual[i + 1] ?? 1 + Math.floor((i * count) / groups),
    manual: mode === 'manual',
  }))
}

function GroupsStep({ draft, patch }: StepProps) {
  const registered = 86
  const groups = Math.ceil(registered / draft.groupSize)
  const targets = draft.course.length
  const rows = groupStarts(targets, groups, draft.grouping, draft.manualStarts)

  return (
    <div className="grid max-w-5xl grid-cols-2 gap-8">
      <section className="flex flex-col gap-5">
        <div>
          <h2 className="text-[15px] font-semibold text-foreground">How are groups made?</h2>
          <div className="mt-2 flex gap-2">
            <Chip active={draft.grouping === 'auto'} onClick={() => patch({ grouping: 'auto' })}>
              Auto from registrations
            </Chip>
            <Chip active={draft.grouping === 'manual'} onClick={() => patch({ grouping: 'manual' })}>
              Manual
            </Chip>
          </div>
        </div>
        <div>
          <h2 className="text-[15px] font-semibold text-foreground">Archers per group</h2>
          <div className="mt-2 flex gap-2">
            {[3, 4, 5].map((n) => (
              <Chip key={n} active={draft.groupSize === n} onClick={() => patch({ groupSize: n })}>
                {n}
              </Chip>
            ))}
          </div>
          <p className="mt-2 text-[12px] text-muted-foreground">
            {registered} registered so far makes {groups} groups across {targets} targets.
          </p>
        </div>
        <Choice
          title="Where do groups start?"
          help="Spreading groups across the course keeps targets from backing up."
          options={[
            { id: 'auto', label: 'Assign automatically', detail: `Spread evenly across all ${targets} targets.` },
            { id: 'host', label: 'I assign each group', detail: 'Set a starting target per group.' },
            { id: 'group', label: 'Groups choose', detail: 'First come, first served on the range.' },
          ]}
          value={draft.start}
          onChange={(v) => patch({ start: v as StartingTargetPolicy })}
        />
        <Choice
          title="Who sets shooting order?"
          help="Order affects pace and fairness."
          options={[
            { id: 'host', label: 'I set it', detail: 'Every group follows the same rotation.' },
            { id: 'group', label: 'Each group decides', detail: 'Groups pick their own method.' },
            { id: 'free', label: 'No set order', detail: 'Archers shoot as they like.' },
          ]}
          value={draft.order}
          onChange={(v) => patch({ order: v as OrderGovernance })}
        />
      </section>

      <section>
        <h2 className="text-[15px] font-semibold text-foreground">Group preview</h2>
        <div className="mt-2 overflow-hidden rounded-2xl border border-border bg-card">
          <div className="grid grid-cols-[3rem_1fr_6rem] gap-2 border-b border-border px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
            <span>Group</span>
            <span>Archers</span>
            <span className="text-right">Start target</span>
          </div>
          <ul className="max-h-[560px] overflow-y-auto">
            {rows.map((g) => (
              <li key={g.number} className="grid grid-cols-[3rem_1fr_6rem] items-center gap-2 border-b border-border/50 px-3 py-1.5">
                <span className="font-mono text-[12px] font-bold text-foreground">G{g.number}</span>
                <span className="text-[12px] text-muted-foreground">
                  {g.number === groups ? registered - draft.groupSize * (groups - 1) : draft.groupSize} archers
                </span>
                {draft.grouping === 'manual' || draft.start === 'host' ? (
                  <select
                    value={g.start}
                    onChange={(e) => patch({ manualStarts: { ...draft.manualStarts, [g.number]: Number(e.target.value) } })}
                    aria-label={`Group ${g.number} starting target`}
                    className="h-8 rounded-lg border border-border bg-background px-2 text-right font-mono text-[12px] text-foreground"
                  >
                    {Array.from({ length: targets }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {i + 1}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-right font-mono text-[12px] font-semibold text-foreground">
                    {draft.start === 'group' ? 'Their pick' : g.start}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}

function checklist(draft: Draft) {
  const enabled = draft.divisions.filter((d) => d.enabled)
  const pins = draft.course.filter((t) => t.pin).length
  return [
    { ok: draft.name.trim().length > 0, text: 'Tournament has a name' },
    { ok: enabled.length > 0, text: `${enabled.length} division${enabled.length === 1 ? '' : 's'} offered` },
    { ok: draft.classes.length > 0, text: `${draft.classes.length} age classes` },
    { ok: draft.rings.length > 1, text: 'At least one scoring ring' },
    { ok: pins === draft.course.length, text: `${pins}/${draft.course.length} target pins placed` },
  ]
}

function ReviewStep({ draft }: { draft: Draft }) {
  const items = checklist(draft)
  const enabled = draft.divisions.filter((d) => d.enabled)
  const rules = draft.preset === 'custom' ? 'Custom' : RULE_PRESETS[draft.preset].name

  return (
    <div className="grid max-w-4xl grid-cols-[1fr_300px] gap-8">
      <section className="flex flex-col gap-2">
        <ReviewRow label="Tournament" value={draft.name} />
        <ReviewRow label="When" value={`${draft.date} · ${draft.time}`} />
        <ReviewRow label="Where" value={draft.location} />
        <ReviewRow label="Entry" value={`$${draft.fee} · ${draft.capacity} spots`} />
        <ReviewRow label="Divisions" value={enabled.map((d) => d.name).join(', ')} />
        <ReviewRow label="Classes" value={draft.classes.map((c) => CLASSES.find((x) => x.id === c)?.name).join(', ')} />
        <ReviewRow label="Scoring" value={`${rules} · ${draft.rings.join(' / ')}`} />
        <ReviewRow label="Per target" value={`${draft.arrows} ${draft.arrows === 1 ? 'arrow' : 'arrows'}`} />
        <ReviewRow
          label="Mulligans"
          value={draft.mulligansAllowed ? `${draft.mulligansPerRound} per archer per round` : 'Not allowed'}
        />
        <ReviewRow label="Course" value={`${draft.course.length} targets · ${draft.yardage} yardage`} />
        <ReviewRow
          label="Groups"
          value={`${draft.grouping === 'auto' ? 'Auto' : 'Manual'}, ${draft.groupSize} per group`}
        />
      </section>
      <aside className="h-fit rounded-2xl border border-border bg-card p-4">
        <h2 className="text-[13px] font-semibold text-foreground">Before you publish</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {items.map((i) => (
            <li key={i.text} className="flex items-center gap-2 text-[13px] text-foreground">
              <span
                className="flex size-4 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: i.ok ? 'var(--success)' : 'var(--gold)' }}
              >
                {i.ok ? <Check className="size-3" style={{ color: 'var(--background)' }} /> : <span className="text-[10px] font-bold" style={{ color: 'var(--background)' }}>!</span>}
              </span>
              {i.text}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}

function PublishButton({ draft }: { draft: Draft }) {
  const { setHostStage, setMode, setShootingOrder, setOrderLocked, setArrowsPerTarget, setMulligans } = useProto()
  const ready = useMemo(() => checklist(draft).every((i) => i.ok), [draft])

  const publish = () => {
    setArrowsPerTarget(draft.arrows)
    setMulligans({ allowed: draft.mulligansAllowed, perRound: draft.mulligansPerRound })
    setMode(draft.scorekeepers === 'single' ? 'single' : 'dual')
    setOrderLocked(draft.order === 'host')
    if (draft.order === 'host') setShootingOrder('fixed')
    setHostStage('published')
  }

  return (
    <button
      type="button"
      onClick={publish}
      className="flex h-10 items-center gap-2 rounded-xl px-5 text-[13px] font-bold"
      style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
      title={ready ? undefined : 'Some checks are incomplete — you can still publish'}
    >
      Publish tournament
      <ArrowRight className="size-4" />
    </button>
  )
}
