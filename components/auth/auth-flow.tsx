'use client'

import { useId, useState, type FormEvent, type ReactNode } from 'react'
import Image from 'next/image'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardList,
  Eye,
  EyeOff,
  Mail,
  ShieldCheck,
  Target,
} from 'lucide-react'
import { DIVISIONS, HOST_CLUB, ME, STAKE_COLORS, TOURNAMENT } from '@/lib/tournament'
import { useProto, type AccountType } from '@/hooks/use-prototype'
import { cn } from '@/lib/utils'

export function AuthFlow() {
  const { authStage } = useProto()
  if (authStage === 'login') return <Login />
  if (authStage === 'signupIntent') return <SignupIntent />
  if (authStage === 'signupDetails') return <SignupDetails />
  if (authStage === 'signupClub') return <SignupClub />
  return <Welcome />
}

// ─── Welcome ─────────────────────────────────────────────────────────────────

function Welcome() {
  const { setAuthStage, viaInvite, setSignupIntent } = useProto()

  const startSignup = () => {
    // An invite link already answers "what are you here for?"
    if (viaInvite) {
      setSignupIntent('archer')
      setAuthStage('signupDetails')
    } else {
      setAuthStage('signupIntent')
    }
  }

  return (
    <div className="relative flex h-full flex-col">
      <div className="relative min-h-0 flex-1">
        <Image
          src="/images/welcome-range.png"
          alt="A 3D deer target in a misty forest clearing with two arrows in the vitals"
          fill
          priority
          sizes="390px"
          className="object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, transparent 35%, color-mix(in oklch, var(--background) 70%, transparent) 70%, var(--background) 100%)',
          }}
          aria-hidden
        />
        <div className="absolute inset-x-0 top-0 flex items-center gap-2 px-5 pt-6">
          <span
            className="flex size-8 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            <Target className="size-4.5" style={{ color: 'var(--primary-foreground)' }} />
          </span>
          <span className="text-[15px] font-bold tracking-tight text-foreground">
            ArrowVision
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-4 px-5 pb-6">
        <div>
          <h1 className="text-[32px] font-semibold leading-[1.05] tracking-tight text-balance text-foreground">
            Every arrow, on the card.
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-pretty text-muted-foreground">
            Register for 3D shoots, keep score with your group, and see results the
            moment the last card is in.
          </p>
        </div>

        {viaInvite && (
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-3.5 py-3">
            <Mail className="size-4.5 shrink-0" style={{ color: 'var(--gold)' }} />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                You&apos;re invited to
              </p>
              <p className="truncate text-[14px] font-semibold text-foreground">
                {TOURNAMENT.name}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <PrimaryButton onClick={startSignup}>
            {viaInvite ? 'Create account to register' : 'Create account'}
            <ArrowRight className="size-4" />
          </PrimaryButton>
          <SecondaryButton onClick={() => setAuthStage('login')}>
            I already have an account
          </SecondaryButton>
        </div>
      </div>
    </div>
  )
}

// ─── Log in ──────────────────────────────────────────────────────────────────

function Login() {
  const { setAuthStage, signIn, accountType, viaInvite, setArcherStage } = useProto()
  const [email, setEmail] = useState(
    accountType === 'host' ? 'events@tomahawkbow.club' : 'luke@riverbend.org',
  )
  const [password, setPassword] = useState('arrowvision')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    // Login never asks "archer or host?" — the account already knows.
    signIn(accountType)
    if (viaInvite && accountType === 'archer') setArcherStage('register')
  }

  return (
    <AuthScreen
      onBack={() => setAuthStage('welcome')}
      title="Welcome back"
      subtitle="Log in to see your shoots and scorecards."
      onSubmit={submit}
      footer={
        <>
          <PrimaryButton type="submit">Log in</PrimaryButton>
          <p className="mt-3 text-center text-[13px] text-muted-foreground">
            New to ArrowVision?{' '}
            <button
              type="button"
              onClick={() => setAuthStage(viaInvite ? 'signupDetails' : 'signupIntent')}
              className="font-semibold text-foreground underline-offset-4 hover:underline"
            >
              Create an account
            </button>
          </p>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
        <PasswordField value={password} onChange={setPassword} autoComplete="current-password" />
        <button
          type="button"
          className="self-end text-[13px] font-semibold text-muted-foreground underline-offset-4 hover:underline"
        >
          Forgot password?
        </button>
      </div>
    </AuthScreen>
  )
}

// ─── Sign up · intent ────────────────────────────────────────────────────────

const INTENTS: {
  id: AccountType
  title: string
  detail: string
  points: string[]
  Icon: typeof Target
}[] = [
  {
    id: 'archer',
    title: 'I shoot tournaments',
    detail: 'For archers',
    points: ['Find and register for shoots', 'Keep score with your group', 'Track your results'],
    Icon: Target,
  },
  {
    id: 'host',
    title: 'I run tournaments',
    detail: 'For clubs and organizers',
    points: ['Set up courses and divisions', 'Publish and take registrations', 'Watch scores come in live'],
    Icon: ClipboardList,
  },
]

function SignupIntent() {
  const { setAuthStage, signupIntent, setSignupIntent } = useProto()

  return (
    <AuthScreen
      onBack={() => setAuthStage('welcome')}
      step={{ current: 1, total: signupIntent === 'host' ? 3 : 2 }}
      title="How will you use ArrowVision?"
      subtitle="This sets up your home screen. You can change it later."
      onSubmit={(e) => {
        e.preventDefault()
        setAuthStage('signupDetails')
      }}
      footer={<PrimaryButton type="submit">Continue</PrimaryButton>}
    >
      <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Account purpose">
        {INTENTS.map(({ id, title, detail, points, Icon }) => {
          const active = signupIntent === id
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setSignupIntent(id)}
              className="rounded-3xl border-2 p-4 text-left transition-colors"
              style={{
                borderColor: active ? 'var(--primary)' : 'var(--border)',
                backgroundColor: active
                  ? 'color-mix(in oklch, var(--primary) 9%, var(--card))'
                  : 'var(--card)',
              }}
            >
              <span className="flex items-start gap-3">
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: active ? 'var(--primary)' : 'var(--secondary)',
                    color: active ? 'var(--primary-foreground)' : 'var(--foreground)',
                  }}
                >
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                    {detail}
                  </span>
                  <span className="mt-0.5 block text-[17px] font-semibold text-foreground">
                    {title}
                  </span>
                </span>
                <RadioDot active={active} />
              </span>
              <span className="mt-3 flex flex-col gap-1.5 pl-13">
                {points.map((p) => (
                  <span key={p} className="flex items-center gap-2 text-[13px] text-muted-foreground">
                    <Check className="size-3.5 shrink-0" style={{ color: 'var(--success)' }} />
                    {p}
                  </span>
                ))}
              </span>
            </button>
          )
        })}
      </div>

      <p className="mt-4 rounded-2xl bg-secondary/60 px-3.5 py-3 text-[12px] leading-relaxed text-muted-foreground">
        <span className="font-semibold text-foreground">Hosts are archers too.</span> A
        host account can register and shoot any tournament, and an archer account can
        add a club whenever it starts running shoots.
      </p>
    </AuthScreen>
  )
}

// ─── Sign up · details ───────────────────────────────────────────────────────

function SignupDetails() {
  const {
    setAuthStage,
    signupIntent,
    setSignupIntent,
    viaInvite,
    setViaInvite,
    signIn,
    setArcherStage,
  } = useProto()
  const isHost = signupIntent === 'host'
  const [name, setName] = useState(ME.name)
  const [email, setEmail] = useState(isHost ? 'events@tomahawkbow.club' : 'luke@riverbend.org')
  const [password, setPassword] = useState('')
  const [division, setDivision] = useState(ME.divisionId)

  const step = viaInvite
    ? { current: 1, total: 1 }
    : { current: 2, total: isHost ? 3 : 2 }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (isHost) {
      setAuthStage('signupClub')
      return
    }
    signIn('archer')
    // Invited archers continue straight into the shoot they were invited to.
    if (viaInvite) setArcherStage('register')
  }

  return (
    <AuthScreen
      onBack={() => setAuthStage(viaInvite ? 'welcome' : 'signupIntent')}
      step={step}
      title={isHost ? 'Your organizer account' : 'Create your archer account'}
      subtitle={
        viaInvite
          ? `Then you'll pick a division for ${TOURNAMENT.name}.`
          : isHost
            ? 'The person who sets up and runs tournaments.'
            : 'Your scores and results follow this account.'
      }
      onSubmit={submit}
      footer={
        <>
          <PrimaryButton type="submit">
            {isHost ? 'Continue' : viaInvite ? 'Create account & register' : 'Create account'}
            <ArrowRight className="size-4" />
          </PrimaryButton>
          {viaInvite && (
            <p className="mt-3 text-center text-[13px] text-muted-foreground">
              Running a tournament instead?{' '}
              <button
                type="button"
                onClick={() => {
                  setViaInvite(false)
                  setSignupIntent('host')
                  setAuthStage('signupIntent')
                }}
                className="font-semibold text-foreground underline-offset-4 hover:underline"
              >
                Sign up as a host
              </button>
            </p>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label="Full name" value={name} onChange={setName} autoComplete="name" />
        <Field
          label={isHost ? 'Work or club email' : 'Email'}
          type="email"
          value={email}
          onChange={setEmail}
          autoComplete="email"
        />
        <PasswordField
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          hint="At least 8 characters"
        />

        {!isHost && (
          <fieldset className="mt-1">
            <legend className="text-[12px] font-semibold text-foreground">
              Usual division{' '}
              <span className="font-normal text-muted-foreground">· optional</span>
            </legend>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              Pre-selected when you register. You can change it per shoot.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DIVISIONS.map((d) => {
                const active = d.id === division
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDivision(d.id)}
                    aria-pressed={active}
                    className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors"
                    style={{
                      borderColor: active ? 'var(--primary)' : 'var(--border)',
                      backgroundColor: active
                        ? 'color-mix(in oklch, var(--primary) 12%, transparent)'
                        : 'transparent',
                      color: active ? 'var(--foreground)' : 'var(--muted-foreground)',
                    }}
                  >
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: STAKE_COLORS[d.stake].color }}
                      aria-hidden
                    />
                    {d.name}
                  </button>
                )
              })}
            </div>
          </fieldset>
        )}
      </div>
    </AuthScreen>
  )
}

// ─── Sign up · club (hosts only) ─────────────────────────────────────────────

function SignupClub() {
  const { setAuthStage, signIn } = useProto()
  const [club, setClub] = useState(HOST_CLUB.name)
  const [location, setLocation] = useState(HOST_CLUB.location)

  return (
    <AuthScreen
      onBack={() => setAuthStage('signupDetails')}
      step={{ current: 3, total: 3 }}
      title="Which club are you hosting for?"
      subtitle="Archers see this on every tournament you publish."
      onSubmit={(e) => {
        e.preventDefault()
        signIn('host')
      }}
      footer={
        <PrimaryButton type="submit">
          Create host account
          <ArrowRight className="size-4" />
        </PrimaryButton>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label="Club or organization" value={club} onChange={setClub} autoComplete="organization" />
        <Field label="City, state" value={location} onChange={setLocation} autoComplete="address-level2" />
      </div>

      <div className="mt-4 flex gap-3 rounded-2xl border border-border bg-card px-3.5 py-3">
        <ShieldCheck className="mt-0.5 size-4.5 shrink-0" style={{ color: 'var(--success)' }} />
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">You can start drafting right away.</span>{' '}
          We confirm the club before your first tournament goes public, so archers know
          results are official.
        </p>
      </div>

      <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
        Club already on ArrowVision? Ask its organizer to add you instead of creating a
        second one.
      </p>
    </AuthScreen>
  )
}

// ─── Building blocks ─────────────────────────────────────────────────────────

function AuthScreen({
  onBack,
  step,
  title,
  subtitle,
  onSubmit,
  footer,
  children,
}: {
  onBack: () => void
  step?: { current: number; total: number }
  title: string
  subtitle: string
  onSubmit: (e: FormEvent) => void
  footer: ReactNode
  children: ReactNode
}) {
  return (
    <form onSubmit={onSubmit} className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-4 pb-2 pt-5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
        >
          <ArrowLeft className="size-4" />
        </button>
        {step && step.total > 1 && (
          <div className="flex flex-1 items-center gap-2">
            <div className="flex flex-1 gap-1" aria-hidden>
              {Array.from({ length: step.total }, (_, i) => (
                <span
                  key={i}
                  className="h-1 flex-1 rounded-full"
                  style={{
                    backgroundColor: i < step.current ? 'var(--primary)' : 'var(--secondary)',
                  }}
                />
              ))}
            </div>
            <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-muted-foreground">
              {step.current}/{step.total}
            </span>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-4 pt-3">
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-balance text-foreground">
          {title}
        </h1>
        <p className="mt-1.5 text-[14px] leading-relaxed text-pretty text-muted-foreground">
          {subtitle}
        </p>
        <div className="mt-5">{children}</div>
      </div>

      <div className="border-t border-border bg-card/80 px-4 pb-5 pt-3 backdrop-blur">
        {footer}
      </div>
    </form>
  )
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  autoComplete,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  autoComplete?: string
}) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[12px] font-semibold text-foreground">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        className="h-12 rounded-xl border border-input bg-secondary/50 px-3.5 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:bg-secondary"
      />
    </div>
  )
}

function PasswordField({
  value,
  onChange,
  autoComplete,
  hint,
}: {
  value: string
  onChange: (v: string) => void
  autoComplete: string
  hint?: string
}) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[12px] font-semibold text-foreground">
        Password
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="h-12 w-full rounded-xl border border-input bg-secondary/50 pl-3.5 pr-12 text-[15px] text-foreground outline-none transition-colors focus:border-ring focus:bg-secondary"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted-foreground"
        >
          {visible ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
        </button>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-[12px] text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}

function RadioDot({ active }: { active: boolean }) {
  return (
    <span
      className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border-2"
      style={{
        borderColor: active ? 'var(--primary)' : 'var(--border)',
        backgroundColor: active ? 'var(--primary)' : 'transparent',
      }}
      aria-hidden
    >
      {active && <Check className="size-3" style={{ color: 'var(--primary-foreground)' }} />}
    </span>
  )
}

function PrimaryButton({
  children,
  onClick,
  type = 'button',
}: {
  children: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-[15px] font-bold transition-transform active:scale-[0.99]"
      style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' }}
    >
      {children}
    </button>
  )
}

function SecondaryButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex h-13 w-full items-center justify-center rounded-2xl border border-border',
        'text-[14px] font-semibold text-foreground transition-colors hover:bg-secondary',
      )}
    >
      {children}
    </button>
  )
}
