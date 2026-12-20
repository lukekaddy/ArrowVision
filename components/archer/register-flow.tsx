'use client'

import { useState } from 'react'
import { ArrowRight, Check, CreditCard, Loader2, PartyPopper } from 'lucide-react'
import { DIVISIONS, STAKE_COLORS, divisionById } from '@/lib/tournament'
import { CLASSES, RULE_LABELS, className, tournamentById } from '@/lib/arrowvision'
import { useProto } from '@/hooks/use-prototype'
import { BackHeader, Chip, PrimaryButton, SecondaryButton, Screen } from '@/components/screen'

/** Division and class → confirm → mock payment → success. */
export function RegisterFlow() {
  const { regStep } = useProto()
  if (regStep === 'confirm') return <Confirm />
  if (regStep === 'pay') return <Pay />
  if (regStep === 'done') return <Done />
  return <Choose />
}

const STEP_NUMBER = { choose: 1, confirm: 2, pay: 3, done: 3 } as const

function Choose() {
  const { setArchStage, tournamentId, regDivision, setRegDivision, regClass, setRegClass, setRegStep } = useRegister()
  const t = tournamentById(tournamentId)
  const divisions = DIVISIONS.filter((d) => t.divisionIds.includes(d.id))

  return (
    <div className="flex h-full flex-col">
      <BackHeader eyebrow="Step 1 of 3" title="Division and class" onBack={() => setArchStage('tournament')} />
      <div className="min-h-0 flex-1">
        <Screen
          footer={
            <PrimaryButton onClick={() => setRegStep('confirm')}>
              Continue
              <ArrowRight className="size-4" />
            </PrimaryButton>
          }
        >
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            Your division sets which stake you shoot from on every target.
          </p>
          <div className="mt-4 flex flex-col gap-2" role="radiogroup" aria-label="Division">
            {divisions.map((d) => {
              const active = d.id === regDivision
              return (
                <button
                  key={d.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setRegDivision(d.id)}
                  className="flex items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left transition-colors"
                  style={{
                    borderColor: active ? 'var(--primary)' : 'var(--border)',
                    backgroundColor: active ? 'color-mix(in oklch, var(--primary) 10%, transparent)' : 'var(--card)',
                  }}
                >
                  <span className="h-10 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: STAKE_COLORS[d.stake].color }} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold text-foreground">{d.name}</span>
                    <span className="block text-[12px] text-muted-foreground">
                      {STAKE_COLORS[d.stake].label} stake · {d.yds} yards
                    </span>
                  </span>
                  {active && (
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: 'var(--primary)' }}>
                      <Check className="size-3.5" style={{ color: 'var(--background)' }} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <p className="mb-2 mt-5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Class</p>
          <div className="flex flex-wrap gap-1.5">
            {CLASSES.map((c) => (
              <Chip key={c.id} active={regClass === c.id} onClick={() => setRegClass(c.id)}>
                {c.name} · {c.note}
              </Chip>
            ))}
          </div>
        </Screen>
      </div>
    </div>
  )
}

function Confirm() {
  const { setArchStage, tournamentId, regDivision, regClass, setRegStep } = useRegister()
  const [agreed, setAgreed] = useState(false)
  const t = tournamentById(tournamentId)
  const d = divisionById(regDivision)

  return (
    <div className="flex h-full flex-col">
      <BackHeader eyebrow="Step 2 of 3" title="Confirm registration" onBack={() => setRegStep('choose')} />
      <div className="min-h-0 flex-1">
        <Screen
          footer={
            <PrimaryButton disabled={!agreed} onClick={() => setRegStep('pay')}>
              Continue to payment
              <ArrowRight className="size-4" />
            </PrimaryButton>
          }
        >
          <div className="rounded-3xl border border-border bg-card p-4">
            <p className="text-[15px] font-semibold text-foreground">{t.name}</p>
            <dl className="mt-3 flex flex-col gap-2.5 text-[13px]">
              <Row label="Date" value={`${t.dateLabel} · ${t.startTime}`} />
              <Row label="Rules" value={`${RULE_LABELS[t.ruleSet]} · ${t.targets} targets`} />
              <Row label="Division" value={d.name} />
              <Row label="Class" value={className(regClass)} />
              <Row label="Stake" value={`${STAKE_COLORS[d.stake].label} · ${d.yds} yd`} />
              <Row label="Entry fee" value={`$${t.entryFee}`} bold />
            </dl>
          </div>
          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-card p-3.5">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 size-4 accent-[var(--primary)]"
            />
            <span className="text-[13px] leading-relaxed text-foreground">
              I agree to the range safety rules and the {RULE_LABELS[t.ruleSet]} scoring rules for this tournament.
            </span>
          </label>
        </Screen>
      </div>
    </div>
  )
}

function Pay() {
  const { tournamentId, setRegStep, completeRegistration } = useRegister()
  const [paying, setPaying] = useState(false)
  const t = tournamentById(tournamentId)

  const pay = () => {
    setPaying(true)
    setTimeout(() => {
      completeRegistration()
      setRegStep('done')
      setPaying(false)
    }, 1100)
  }

  return (
    <div className="flex h-full flex-col">
      <BackHeader eyebrow="Step 3 of 3" title="Payment" onBack={() => setRegStep('confirm')} />
      <div className="min-h-0 flex-1">
        <Screen
          footer={
            <PrimaryButton disabled={paying} onClick={pay}>
              {paying ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Processing…
                </>
              ) : (
                <>Pay ${t.entryFee}</>
              )}
            </PrimaryButton>
          }
        >
          <div className="flex items-center gap-2 rounded-2xl bg-secondary/60 px-3.5 py-2.5 text-[12px] text-muted-foreground">
            <CreditCard className="size-4 shrink-0" />
            Mock payment. No card is charged in the prototype.
          </div>
          <div className="mt-4 flex flex-col gap-3">
            <Field label="Card number" value="4242 4242 4242 4242" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Expiry" value="08 / 28" />
              <Field label="CVC" value="123" />
            </div>
            <Field label="Name on card" value="Luke Brandt" />
          </div>
          <div className="mt-5 flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3">
            <span className="text-[13px] text-muted-foreground">Total</span>
            <span className="font-mono text-[18px] font-bold text-foreground">${t.entryFee}.00</span>
          </div>
        </Screen>
      </div>
    </div>
  )
}

function Done() {
  const { setArchStage, tournamentId, regDivision, regClass } = useRegister()
  const t = tournamentById(tournamentId)
  const d = divisionById(regDivision)

  return (
    <Screen
      footer={
        <div className="flex flex-col gap-2">
          <PrimaryButton onClick={() => setArchStage('home')}>Go to home</PrimaryButton>
          <SecondaryButton onClick={() => setArchStage('tournament')}>View tournament</SecondaryButton>
        </div>
      }
    >
      <div className="flex flex-col items-center pt-10 text-center">
        <span
          className="flex size-16 items-center justify-center rounded-full"
          style={{ backgroundColor: 'color-mix(in oklch, var(--success) 18%, transparent)', color: 'var(--success)' }}
        >
          <PartyPopper className="size-8" />
        </span>
        <h1 className="mt-4 text-2xl font-semibold text-balance text-foreground">You&apos;re in</h1>
        <p className="mt-1.5 max-w-[16rem] text-[13px] leading-relaxed text-muted-foreground">
          {t.name} · {t.dateLabel}. Your group assignment arrives the day before.
        </p>
        <div className="mt-5 w-full rounded-3xl border border-border bg-card p-4 text-left">
          <dl className="flex flex-col gap-2.5 text-[13px]">
            <Row label="Division" value={d.name} />
            <Row label="Class" value={className(regClass)} />
            <Row label="Paid" value={`$${t.entryFee}.00`} bold />
          </dl>
        </div>
      </div>
    </Screen>
  )
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={bold ? 'font-mono font-bold text-foreground' : 'text-right font-medium text-foreground'}>{value}</dd>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <label className="block">
      <span className="text-[11px] font-semibold text-muted-foreground">{label}</span>
      <input
        defaultValue={value}
        className="mt-1 h-11 w-full rounded-xl border border-border bg-card px-3 font-mono text-[14px] text-foreground"
      />
    </label>
  )
}

function useRegister() {
  const p = useProto()
  return { ...p, setArchStage: p.setArcherStage }
}

export { STEP_NUMBER }
