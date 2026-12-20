'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  ARCHERS,
  GROUP,
  ME_ID,
  TOTAL_TARGETS,
  TOURNAMENT,
  DEFAULT_SCOREKEEPERS,
  archerById,
  agreementKey,
  arrowSlots,
  entryKey,
  isComplete,
  maxTargetScoreFor,
  mismatchSeedsFor,
  seededArrow,
  targetTotal as computeTargetTotal,
  type ArrowsPerTarget,
  type ArrowValue,
  type ShootingOrderMode,
  type TargetArrows,
} from '@/lib/tournament'
import {
  INITIAL_FLAGS,
  LIVE_RINGS,
  LOW_CONFIDENCE,
  REGISTERED_IDS,
  SEEDED_MULLIGANS,
  pointForScore,
  scoreAt,
  simulateShot,
  synthShot,
  flagShot,
  type CamScenario,
  type FlagItem,
  type MulliganPolicy,
  type Shot,
} from '@/lib/arrowvision'

// ─── Journey stages ──────────────────────────────────────────────────────────
export type Role = 'host' | 'archer' | 'scorekeeper'
export type HostStage =
  | 'dashboard'
  | 'create'
  | 'published'
  | 'registrations'
  | 'live'
  | 'results'
export type ArcherStage =
  | 'find'
  | 'tournament'
  | 'register'
  | 'home'
  | 'group'
  | 'lobby'
  | 'round'
  | 'leaderboard'
export type RoundScreen = 'archer' | 'scoring' | 'camera'
export type RegisterStep = 'choose' | 'confirm' | 'pay' | 'done'
export type CamPhase = 'arrive' | 'live' | 'result' | 'summary'
export type CamState = {
  phase: CamPhase
  pending: Shot | null
  adjusting: boolean
  /** Which harness result variant is showing, so the screen map can highlight it. */
  demo: 'mulligan' | null
}
const INITIAL_CAM: CamState = { phase: 'arrive', pending: null, adjusting: false, demo: null }

/** Host stages that render as a desktop console rather than inside the phone. */
export const DESKTOP_HOST_STAGES: HostStage[] = ['create', 'registrations', 'live', 'results']
export const WIZARD_STEP_COUNT = 6
/** `skips` gates final submission until every skipped target is dealt with. */
export type RoundPhase = 'active' | 'skips' | 'reconcile' | 'submitting' | 'complete'
export type Connectivity = 'online' | 'offline' | 'waiting'
export type ScorekeeperMode = 'single' | 'dual'
export type MyPosition = 'shooting' | 'next' | 'later' | 'done'

/**
 * Signed-out screens. `signedIn` hands over to the role-based app.
 * Sign-up is one account type with an intent: hosting is a capability an
 * account gains by adding a club, not a separate kind of user.
 */
export type AuthStage =
  | 'signedIn'
  | 'welcome'
  | 'login'
  | 'signupIntent'
  | 'signupDetails'
  | 'signupClub'
export type AccountType = 'archer' | 'host'

/** Every screen reachable from the prototype's screen map. */
export type ScreenId =
  | 'welcome'
  | 'login'
  | 'signupIntent'
  | 'signupDetails'
  | 'signupClub'
  | 'archerHome'
  | 'find'
  | 'tournament'
  | 'register'
  | 'registerConfirm'
  | 'registerPay'
  | 'registerDone'
  | 'leaderboard'
  | 'group'
  | 'lobby'
  | 'round'
  | 'scorecard'
  | 'camArrive'
  | 'camLive'
  | 'camResult'
  | 'camResultLow'
  | 'camResultMiss'
  | 'camResultMulligan'
  | 'camSummary'
  | 'replayHit'
  | 'replayMiss'
  | 'replayHost'
  | 'hostHome'
  | 'hostCreate'
  | 'hostCreateDivisions'
  | 'hostCreateScoring'
  | 'hostCreateCourse'
  | 'hostCreateGroups'
  | 'hostCreateReview'
  | 'hostPublished'
  | 'hostRegistrations'
  | 'hostLive'
  | 'hostResults'

const WIZARD_SCREENS: ScreenId[] = [
  'hostCreate',
  'hostCreateDivisions',
  'hostCreateScoring',
  'hostCreateCourse',
  'hostCreateGroups',
  'hostCreateReview',
]

const HOST_SCREEN_STAGE: Partial<Record<ScreenId, HostStage>> = {
  hostHome: 'dashboard',
  hostPublished: 'published',
  hostRegistrations: 'registrations',
  hostLive: 'live',
  hostResults: 'results',
}

const REGISTER_SCREEN_STEP: Partial<Record<ScreenId, RegisterStep>> = {
  register: 'choose',
  registerConfirm: 'confirm',
  registerPay: 'pay',
  registerDone: 'done',
}

export type Mismatch = {
  target: number
  archerId: string
  arrow: 1 | 2
  mine: ArrowValue | null
  other: ArrowValue
}

const SUBMIT_MS = 1500

function useProtoState() {
  // ── Where we are in the product ───────────────────────────────────────────
  const [role, setRole] = useState<Role>('scorekeeper')
  const [hostStage, setHostStage] = useState<HostStage>('dashboard')
  const [archerStage, setArcherStage] = useState<ArcherStage>('round')
  const [roundScreen, setRoundScreen] = useState<RoundScreen>('archer')
  const [roundPhase, setRoundPhase] = useState<RoundPhase>('active')

  // ── Account ───────────────────────────────────────────────────────────────
  const [authStage, setAuthStage] = useState<AuthStage>('signedIn')
  /** What the signed-in account can do. Hosts can always shoot as well. */
  const [accountType, setAccountType] = useState<AccountType>('archer')
  const [signupIntent, setSignupIntent] = useState<AccountType>('archer')
  /** Arrived from a tournament's registration link — intent is already known. */
  const [viaInvite, setViaInvite] = useState(false)

  // ── Tournament-day context ────────────────────────────────────────────────
  const [connectivity, setConnectivity] = useState<Connectivity>('online')
  const [mode, setMode] = useState<ScorekeeperMode>('dual')
  /**
   * The tournament's scoring format. Screens read this rather than branching on
   * their own, so one Live Scoring experience covers both formats.
   */
  const [arrowsPerTarget, setArrowsPerTargetState] = useState<ArrowsPerTarget>(
    TOURNAMENT.arrowsPerTarget,
  )
  const [startTarget, setStartTarget] = useState(GROUP.startTarget)
  const [shootingOrder, setShootingOrder] = useState<ShootingOrderMode>('fixed')
  const [myPosition, setMyPosition] = useState<MyPosition>('next')
  const [scorekeeperIds, setScorekeeperIds] = useState<string[]>(DEFAULT_SCOREKEEPERS)

  // ── Registration + group ──────────────────────────────────────────────────
  const [registered, setRegistered] = useState(true)
  const [groupFormed, setGroupFormed] = useState(true)
  const [orderLocked, setOrderLocked] = useState(true)

  // ── The round ─────────────────────────────────────────────────────────────
  /** Position in the group's route. 42 means every target has been attempted. */
  const [routeIndex, setRouteIndex] = useState(21)
  /** THIS scorekeeper's own card. Never merged with the other scorekeeper's. */
  const [myEntries, setMyEntries] = useState<Record<string, TargetArrows>>({})
  const [skipped, setSkipped] = useState<number[]>([])
  const [skipResolved, setSkipResolved] = useState<Record<number, 'skipped' | 'return'>>({})
  /** Route index at which an archer stopped shooting. No zeroes are inserted. */
  const [dnfAt, setDnfAt] = useState<Record<string, number>>({})
  const [pendingTransferId, setPendingTransferId] = useState<string | null>(null)
  const [mismatchCount, setMismatchCount] = useState(3)
  /**
   * Arrows the two scorekeepers have explicitly settled, keyed by
   * `archer|target|arrow`. Agreement is recorded rather than inferred, because
   * "we agreed my number was right" is just as valid an outcome as adopting
   * theirs — inferring it from the cards converging would strand that case.
   */
  const [agreedArrows, setAgreedArrows] = useState<Record<string, number | null>>({})

  // ── Discovery + registration ──────────────────────────────────────────────
  const [tournamentId, setTournamentId] = useState('tomahawk')
  const [tournamentBack, setTournamentBack] = useState<'home' | 'find'>('home')
  const [registeredIds, setRegisteredIds] = useState<string[]>(REGISTERED_IDS)
  const [regStep, setRegStep] = useState<RegisterStep>('choose')
  const [regDivision, setRegDivision] = useState(archerById(ME_ID).divisionId)
  const [regClass, setRegClass] = useState('adult')

  // ── Host console ──────────────────────────────────────────────────────────
  const [wizardStep, setWizardStep] = useState(0)
  const [flags, setFlags] = useState<FlagItem[]>(INITIAL_FLAGS)

  // ── Shots, replays, camera ────────────────────────────────────────────────
  const [mulligans, setMulligans] = useState<MulliganPolicy>({ allowed: true, perRound: 2 })
  const [scorecardOpen, setScorecardOpen] = useState(false)
  /** Every recorded shot, including ones a mulligan replaced. */
  const [shots, setShots] = useState<Shot[]>([])
  const [cam, setCam] = useState<CamState>(INITIAL_CAM)
  const [camNonce, setCamNonce] = useState(0)
  const [replay, setReplay] = useState<{ shot: Shot; override: boolean } | null>(null)

  // ── Route helpers (bound to this group's starting target) ──────────────────
  const targetAt = useCallback(
    (index: number) => ((startTarget - 1 + index) % TOTAL_TARGETS) + 1,
    [startTarget],
  )
  const routeIndexOf = useCallback(
    (target: number) => (target - startTarget + TOTAL_TARGETS) % TOTAL_TARGETS,
    [startTarget],
  )
  const route = useMemo(
    () => Array.from({ length: TOTAL_TARGETS }, (_, i) => targetAt(i)),
    [targetAt],
  )

  const currentTarget = targetAt(Math.min(routeIndex, TOTAL_TARGETS - 1))
  const completedCount = routeIndex
  const remainingCount = TOTAL_TARGETS - routeIndex

  // ── Scoring format helpers ────────────────────────────────────────────────
  // Bound to the active format so screens never pass the arrow count around.
  const maxTargetScore = maxTargetScoreFor(arrowsPerTarget)
  const slots = useMemo(() => arrowSlots(arrowsPerTarget), [arrowsPerTarget])

  const targetTotal = useCallback(
    (arrows: TargetArrows | undefined) => computeTargetTotal(arrows, arrowsPerTarget),
    [arrowsPerTarget],
  )
  const isTargetComplete = useCallback(
    (arrows: TargetArrows | undefined) => isComplete(arrows, arrowsPerTarget),
    [arrowsPerTarget],
  )

  // ── Withdrawal (DNF) ──────────────────────────────────────────────────────
  const isDnf = useCallback((id: string) => id in dnfAt, [dnfAt])

  /** Was this archer still shooting when the group reached this target? */
  const wasShooting = useCallback(
    (id: string, target: number) => {
      const stopped = dnfAt[id]
      return stopped === undefined || routeIndexOf(target) < stopped
    },
    [dnfAt, routeIndexOf],
  )

  const markDnf = useCallback(
    (id: string) => {
      setDnfAt((prev) => (id in prev ? prev : { ...prev, [id]: routeIndex }))
      // Drop any partial entry for the target in progress — never a zero.
      setMyEntries((prev) => {
        const next = { ...prev }
        delete next[entryKey(id, targetAt(routeIndex))]
        return next
      })
    },
    [routeIndex, targetAt],
  )

  // ── The two independent scorecards ────────────────────────────────────────
  /**
   * This scorekeeper's record. Targets the group has already walked past are
   * backfilled from the seeded generator so a field test can start mid-round.
   */
  const myArrows = useCallback(
    (archerId: string, target: number): TargetArrows | undefined => {
      const override = myEntries[entryKey(archerId, target)]
      if (override) return override
      if (skipped.includes(target)) return undefined
      if (!wasShooting(archerId, target)) return undefined
      if (routeIndexOf(target) >= routeIndex) return undefined
      return {
        a1: seededArrow(archerId, target, 1),
        // Single-arrow formats leave the second slot genuinely empty.
        a2: arrowsPerTarget === 2 ? seededArrow(archerId, target, 2) : null,
      }
    },
    [myEntries, skipped, wasShooting, routeIndexOf, routeIndex, arrowsPerTarget],
  )

  const activeSeeds = useMemo(
    () => mismatchSeedsFor(arrowsPerTarget).slice(0, mismatchCount),
    [arrowsPerTarget, mismatchCount],
  )

  /**
   * The other scorekeeper's INDEPENDENT record. Deliberately never surfaced
   * during the round — only the end-of-round reconciliation reads it.
   */
  const otherArrows = useCallback(
    (archerId: string, target: number): TargetArrows | undefined => {
      if (skipped.includes(target)) return undefined
      if (!wasShooting(archerId, target)) return undefined
      if (routeIndexOf(target) >= routeIndex) return undefined
      const arrows: TargetArrows = {
        a1: seededArrow(archerId, target, 1),
        a2: arrowsPerTarget === 2 ? seededArrow(archerId, target, 2) : null,
      }
      // A shot the camera recorded (or a host settled) is the shared record, so
      // there is nothing for the second card to disagree with.
      for (const s of shots) {
        if (s.replaced || s.archerId !== archerId || s.target !== target) continue
        if (s.arrow === 1) arrows.a1 = s.finalScore as ArrowValue
        else if (arrowsPerTarget === 2) arrows.a2 = s.finalScore as ArrowValue
      }
      for (const s of activeSeeds) {
        if (s.archerId === archerId && s.target === target) {
          if (s.arrow === 1) arrows.a1 = s.other
          else arrows.a2 = s.other
        }
      }
      return arrows
    },
    [skipped, wasShooting, routeIndexOf, routeIndex, activeSeeds, arrowsPerTarget, shots],
  )

  // ── Score entry ───────────────────────────────────────────────────────────
  const setArrows = useCallback(
    (archerId: string, target: number, arrows: TargetArrows) => {
      setMyEntries((prev) => ({ ...prev, [entryKey(archerId, target)]: arrows }))
    },
    [],
  )

  const clearArrows = useCallback((archerId: string, target: number) => {
    setMyEntries((prev) => {
      const next = { ...prev }
      delete next[entryKey(archerId, target)]
      return next
    })
  }, [])

  /**
   * Settle a disputed arrow. The agreed value is written to this card AND the
   * agreement is recorded, so keeping your own original number still counts as
   * resolved and the round can be submitted.
   */
  const settleArrow = useCallback(
    (archerId: string, target: number, arrows: TargetArrows, arrow: 1 | 2) => {
      setArrows(archerId, target, arrows)
      setAgreedArrows((prev) => ({
        ...prev,
        [agreementKey(archerId, target, arrow)]: arrow === 1 ? arrows.a1 : arrows.a2,
      }))
    },
    [setArrows],
  )

  // ── Group roster for the current target ───────────────────────────────────
  const groupArchers = ARCHERS
  const activeArchers = useMemo(
    () => groupArchers.filter((a) => !isDnf(a.id)),
    [groupArchers, isDnf],
  )

  /** Archers still owed a score on the target in progress. */
  const unscored = useMemo(
    () =>
      activeArchers.filter(
        (a) => !isTargetComplete(myEntries[entryKey(a.id, currentTarget)]),
      ),
    [activeArchers, myEntries, currentTarget, isTargetComplete],
  )

  const scoredCount = activeArchers.length - unscored.length
  /**
   * Advancement depends ONLY on this scorekeeper's own card. The second
   * scorekeeper is never waited for and never compared during the round.
   */
  const canAdvance = unscored.length === 0

  // ── Target navigation ─────────────────────────────────────────────────────
  const advance = useCallback(() => {
    setRouteIndex((i) => Math.min(i + 1, TOTAL_TARGETS))
  }, [])

  const skipTarget = useCallback(() => {
    const target = targetAt(routeIndex)
    setSkipped((prev) => (prev.includes(target) ? prev : [...prev, target]))
    setMyEntries((prev) => {
      const next = { ...prev }
      for (const a of ARCHERS) delete next[entryKey(a.id, target)]
      return next
    })
    advance()
  }, [routeIndex, targetAt, advance])

  const resolveSkip = useCallback((target: number, how: 'skipped' | 'return') => {
    setSkipResolved((prev) => ({ ...prev, [target]: how }))
    if (how === 'return') {
      // Returning to the target puts it back in play as unscored.
      setSkipped((prev) => prev.filter((t) => t !== target))
    }
  }, [])

  const unresolvedSkips = useMemo(
    () => skipped.filter((t) => !skipResolved[t]),
    [skipped, skipResolved],
  )

  // ── Scorekeeper transfer ──────────────────────────────────────────────────
  const initiateTransfer = useCallback((id: string) => setPendingTransferId(id), [])
  const declineTransfer = useCallback(() => setPendingTransferId(null), [])

  const acceptTransfer = useCallback(() => {
    setPendingTransferId((id) => {
      if (!id) return null
      setScorekeeperIds((prev) => prev.map((s) => (s === ME_ID ? id : s)))
      // Handing off means this device is a plain archer again — scores and
      // round progress are untouched.
      setRole('archer')
      setRoundScreen('archer')
      return null
    })
  }, [])

  const iAmScorekeeper = role === 'scorekeeper' && scorekeeperIds.includes(ME_ID)

  // ── End-of-round detection ────────────────────────────────────────────────
  // There is no "End Round" button: once every active archer has a complete
  // record for every required target, reconciliation begins on its own.
  useEffect(() => {
    if (roundPhase !== 'active') return
    if (routeIndex < TOTAL_TARGETS) return
    setRoundPhase(unresolvedSkips.length > 0 ? 'skips' : 'reconcile')
  }, [roundPhase, routeIndex, unresolvedSkips.length])

  // Leaving the skip-resolution gate continues into reconciliation.
  useEffect(() => {
    if (roundPhase === 'skips' && unresolvedSkips.length === 0) {
      setRoundPhase('reconcile')
    }
  }, [roundPhase, unresolvedSkips.length])

  // ── Reconciliation (arrow level, whole card) ──────────────────────────────
  const mismatches = useMemo<Mismatch[]>(() => {
    if (mode === 'single') return []
    const out: Mismatch[] = []
    for (const target of route) {
      if (skipped.includes(target)) continue
      for (const archer of ARCHERS) {
        if (!wasShooting(archer.id, target)) continue
        const mine = myArrows(archer.id, target)
        const theirs = otherArrows(archer.id, target)
        if (!mine || !theirs) continue
        // Compared arrow by arrow — two cards that total the same but disagree
        // on which arrow scored what are still a genuine mismatch. Single-arrow
        // tournaments simply have one slot to compare.
        ;slots.forEach((arrow) => {
          const m = arrow === 1 ? mine.a1 : mine.a2
          const t = arrow === 1 ? theirs.a1 : theirs.a2
          if (t == null) return
          // An arrow the pair has already settled is no longer in dispute, even
          // if the two original cards still hold different numbers.
          if (agreementKey(archer.id, target, arrow) in agreedArrows) return
          if (m !== t) {
            out.push({ target, archerId: archer.id, arrow, mine: m, other: t })
          }
        })
      }
    }
    return out
  }, [mode, route, skipped, wasShooting, myArrows, otherArrows, agreedArrows, slots])

  /** Seeded differences the pair has explicitly settled, either way. */
  const resolvedCount = useMemo(() => {
    if (mode === 'single') return 0
    return activeSeeds.filter(
      (s) => agreementKey(s.archerId, s.target, s.arrow) in agreedArrows,
    ).length
  }, [mode, activeSeeds, agreedArrows])

  const totalDifferences = mode === 'single' ? 0 : activeSeeds.length

  // Matching cards submit themselves; so does resolving the final difference.
  useEffect(() => {
    if (roundPhase !== 'reconcile') return
    if (mismatches.length > 0) return
    setRoundPhase('submitting')
    const t = setTimeout(() => setRoundPhase('complete'), SUBMIT_MS)
    return () => clearTimeout(t)
  }, [roundPhase, mismatches.length])

  // ── Finals ────────────────────────────────────────────────────────────────
  const finalTotal = useCallback(
    (archerId: string) =>
      route.reduce((sum, target) => sum + (targetTotal(myArrows(archerId, target)) ?? 0), 0),
    [route, myArrows, targetTotal],
  )

  const runningTotal = useCallback(
    (archerId: string, throughRouteIndex = routeIndex) =>
      route
        .slice(0, throughRouteIndex)
        .reduce((sum, target) => sum + (targetTotal(myArrows(archerId, target)) ?? 0), 0),
    [route, myArrows, routeIndex, targetTotal],
  )

  /** Most recent completed targets, oldest → newest, for the recent strip. */
  const recentTargets = useCallback(
    (count: number) => {
      const start = Math.max(0, routeIndex - count)
      return route.slice(start, routeIndex)
    },
    [route, routeIndex],
  )

  // ── Shooting order ──────────────────────────────────────────────────��─────
  const order = useMemo(() => {
    const pool = activeArchers.map((a) => a.id)
    if (shootingOrder === 'free') return []
    if (shootingOrder === 'fixed') return pool
    if (shootingOrder === 'random') {
      return [...pool].sort((a, b) => (a > b ? 1 : -1)).reverse()
    }
    // Highest previous target score shoots first.
    const prev = routeIndex > 0 ? route[routeIndex - 1] : null
    if (prev == null) return pool
    return [...pool].sort(
      (a, b) =>
        (targetTotal(myArrows(b, prev)) ?? 0) - (targetTotal(myArrows(a, prev)) ?? 0),
    )
  }, [activeArchers, shootingOrder, routeIndex, route, myArrows, targetTotal])

  const myOrderIndex = order.indexOf(ME_ID)
  const turnIndex = useMemo(() => {
    if (order.length === 0) return 0
    switch (myPosition) {
      case 'shooting':
        return myOrderIndex
      case 'next':
        return Math.max(0, myOrderIndex - 1)
      case 'later':
        return Math.max(0, myOrderIndex - 3)
      case 'done':
        return Math.min(order.length - 1, myOrderIndex + 1)
    }
  }, [order, myOrderIndex, myPosition])

  // ── Mulligans ─────────────────────────────────────────────────────────────
  const mulligansUsed = useCallback(
    (id: string) =>
      shots.filter((s) => s.replaced && s.archerId === id).length +
      SEEDED_MULLIGANS.filter((m) => m.archerId === id && routeIndexOf(m.target) < routeIndex)
        .length,
    [shots, routeIndexOf, routeIndex],
  )
  const mulligansLeft = useCallback(
    (id: string) =>
      mulligans.allowed ? Math.max(0, mulligans.perRound - mulligansUsed(id)) : 0,
    [mulligans, mulligansUsed],
  )

  // ── Shots + replay ────────────────────────────────────────────────────────
  /** The shot behind a score. History is synthesized; camera shots are real. */
  const shotFor = useCallback(
    (archerId: string, target: number, arrow: 1 | 2): Shot | null => {
      let stored: Shot | null = null
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i]
        if (!s.replaced && s.archerId === archerId && s.target === target && s.arrow === arrow) {
          stored = s
          break
        }
      }
      const a = myArrows(archerId, target)
      const v = arrow === 1 ? a?.a1 : a?.a2
      if (stored && (v == null || stored.finalScore === v)) return stored
      if (v == null) return null
      const mulligan =
        mulligans.allowed &&
        SEEDED_MULLIGANS.some(
          (m) => m.archerId === archerId && m.target === target && m.arrow === arrow,
        )
      return synthShot({ archerId, target, arrow, score: v, mulligan })
    },
    [shots, myArrows, mulligans.allowed],
  )

  const openReplay = useCallback((shot: Shot, override = false) => {
    setReplay({ shot, override })
  }, [])
  const closeReplay = useCallback(() => setReplay(null), [])

  /** A human decision that replaces the camera's score, with the reason on record. */
  const overrideShot = useCallback(
    (shot: Shot, score: number, reason: string) => {
      const next: Shot = {
        ...shot,
        finalScore: score,
        missed: score === 0,
        source: 'override',
        overrideReason: reason,
      }
      setShots((prev) => [...prev.filter((s) => s.id !== next.id), next])
      if (ARCHERS.some((a) => a.id === shot.archerId)) {
        const key = entryKey(shot.archerId, shot.target)
        const base = myEntries[key] ?? myArrows(shot.archerId, shot.target) ?? { a1: null, a2: null }
        setMyEntries((prev) => ({
          ...prev,
          [key]: { ...base, [shot.arrow === 1 ? 'a1' : 'a2']: score as ArrowValue },
        }))
      }
      setFlags((fs) =>
        fs.map((f) =>
          `flag:${f.id}` === shot.id ? { ...f, status: 'overridden', resolvedScore: score } : f,
        ),
      )
      setReplay((r) => (r ? { shot: next, override: false } : r))
    },
    [myEntries, myArrows],
  )

  const acceptFlag = useCallback((id: string) => {
    setFlags((fs) =>
      fs.map((f) =>
        f.id === id ? { ...f, status: 'accepted', resolvedScore: f.suggested } : f,
      ),
    )
  }, [])

  // ── Camera live scoring ───────────────────────────────────────────────────
  const camOrder = useMemo(
    () => (order.length > 0 ? order : activeArchers.map((a) => a.id)),
    [order, activeArchers],
  )
  /** One entry per arrow the group will shoot at this target, in order. */
  const camTurns = useMemo(
    () => camOrder.flatMap((archerId) => slots.map((arrow) => ({ archerId, arrow }))),
    [camOrder, slots],
  )
  const targetShots = useMemo(
    () => shots.filter((s) => s.target === currentTarget && s.capture === 'camera' && !s.replaced),
    [shots, currentTarget],
  )
  const camStepRaw = camTurns.findIndex(
    (t) => !targetShots.some((s) => s.archerId === t.archerId && s.arrow === t.arrow),
  )
  const camDone = camStepRaw === -1
  const camStep = camDone ? camTurns.length : camStepRaw
  const currentTurn = camDone ? null : camTurns[camStepRaw]

  const commitShot = useCallback((shot: Shot) => {
    setShots((prev) => [...prev.filter((s) => s.id !== shot.id), shot])
    if (shot.replaced) return
    const key = entryKey(shot.archerId, shot.target)
    setMyEntries((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] ?? { a1: null, a2: null }),
        [shot.arrow === 1 ? 'a1' : 'a2']: shot.finalScore as ArrowValue,
      },
    }))
  }, [])

  const camStart = useCallback(() => {
    setCam((c) => ({ ...c, phase: 'live', pending: null, adjusting: false }))
  }, [])
  const camStop = useCallback(() => {
    setCam({ ...INITIAL_CAM })
  }, [])

  const camSimulate = useCallback(
    (scenario: CamScenario) => {
      if (!currentTurn) return
      const mulligan = shots.some(
        (s) =>
          s.replaced &&
          s.archerId === currentTurn.archerId &&
          s.target === currentTarget &&
          s.arrow === currentTurn.arrow,
      )
      const nonce = camNonce + 1
      setCamNonce(nonce)
      const shot = simulateShot({ ...currentTurn, target: currentTarget, scenario, nonce, mulligan })
      setCam((c) => ({ ...c, phase: 'result', pending: shot, adjusting: false, demo: null }))
    },
    [currentTurn, currentTarget, shots, camNonce],
  )

  const camPatchPending = useCallback((patch: Partial<Shot>) => {
    setCam((c) => (c.pending ? { ...c, pending: { ...c.pending, ...patch } } : c))
  }, [])
  const camSetAdjusting = useCallback((adjusting: boolean) => {
    setCam((c) => ({ ...c, adjusting }))
  }, [])
  const camMoveMarker = useCallback(
    (p: { x: number; y: number }) => {
      const score = scoreAt(p, LIVE_RINGS)
      camPatchPending({ hit: p, finalScore: score, missed: score === 0, source: 'manual' })
    },
    [camPatchPending],
  )
  const camSetScore = useCallback(
    (score: number) => {
      setCam((c) =>
        c.pending
          ? {
              ...c,
              pending: {
                ...c.pending,
                finalScore: score,
                missed: score === 0,
                source: 'manual',
                hit: pointForScore(score, LIVE_RINGS, `${c.pending.id}:adj${score}`),
              },
            }
          : c,
      )
    },
    [],
  )

  const camConfirm = useCallback(() => {
    const p = cam.pending
    if (!p) return
    commitShot(p)
    const remaining = camTurns.length - (camStep + 1)
    setCam((c) => ({
      ...c,
      pending: null,
      adjusting: false,
      demo: null,
      phase: remaining > 0 ? 'live' : 'summary',
    }))
  }, [cam.pending, commitShot, camTurns.length, camStep])

  /** Re-shoot: the first shot stays in history, marked replaced. */
  const camMulligan = useCallback(() => {
    const p = cam.pending
    if (!p) return
    commitShot({ ...p, replaced: true })
    setCam((c) => ({ ...c, pending: null, adjusting: false, demo: null, phase: 'live' }))
  }, [cam.pending, commitShot])

  const camNextTarget = useCallback(() => {
    setRouteIndex((i) => Math.min(i + 1, TOTAL_TARGETS))
    setCam({ ...INITIAL_CAM })
  }, [])

  /** Lands in any camera state, with enough history seeded to make it real. */
  const enterCamera = useCallback(
    (phase: CamPhase, scenario: CamScenario = 'hit', demo: CamState['demo'] = null) => {
      setAuthStage('signedIn')
      setRole((r) => (r === 'host' ? 'scorekeeper' : r))
      setArcherStage('round')
      setRoundScreen('camera')
      setRoundPhase('active')
      setScorecardOpen(false)
      setReplay(null)
      if (demo === 'mulligan') setMulligans((m) => (m.allowed ? m : { allowed: true, perRound: 2 }))
      const idx = routeIndex >= TOTAL_TARGETS ? 21 : routeIndex
      setRouteIndex(idx)
      const target = targetAt(Math.min(idx, TOTAL_TARGETS - 1))
      const k =
        phase === 'summary'
          ? camTurns.length
          : phase === 'live'
            ? Math.min(2, camTurns.length - 1)
            : phase === 'result'
              ? Math.min(1, camTurns.length - 1)
              : 0
      const seeded = camTurns.slice(0, k).map((t, j) =>
        simulateShot({ ...t, target, scenario: 'hit', nonce: 900 + j, mulligan: false }),
      )
      setShots((prev) => [
        ...prev.filter((s) => !(s.target === target && s.capture === 'camera')),
        ...seeded,
      ])
      setMyEntries((prev) => {
        const next = { ...prev }
        for (const a of ARCHERS) delete next[entryKey(a.id, target)]
        for (const s of seeded) {
          const key = entryKey(s.archerId, target)
          next[key] = {
            ...(next[key] ?? { a1: null, a2: null }),
            [s.arrow === 1 ? 'a1' : 'a2']: s.finalScore as ArrowValue,
          }
        }
        return next
      })
      const turn = camTurns[k]
      const pending =
        phase === 'result' && turn
          ? simulateShot({ ...turn, target, scenario, nonce: 800, mulligan: false })
          : null
      setCam({ phase, pending, adjusting: false, demo })
    },
    [routeIndex, targetAt, camTurns],
  )

  // ── Discovery + registration ──────────────────────────────────────────────
  const openTournament = useCallback((id: string, from: 'home' | 'find') => {
    setTournamentId(id)
    setTournamentBack(from)
    setArcherStage('tournament')
  }, [])

  const completeRegistration = useCallback(() => {
    setRegisteredIds((prev) => (prev.includes(tournamentId) ? prev : [...prev, tournamentId]))
  }, [tournamentId])

  // ── Demo jumps ────────────────────────────────────────────────────────────
  const resetRound = useCallback(() => {
    setShots([])
    setCam({ ...INITIAL_CAM })
    setReplay(null)
    setMyEntries({})
    setAgreedArrows({})
    setSkipped([])
    setSkipResolved({})
    setDnfAt({})
    setPendingTransferId(null)
    setScorekeeperIds(DEFAULT_SCOREKEEPERS)
  }, [])

  /**
   * Switching format clears the round: entries captured under the other arrow
   * count would be a different shape, and half-migrated cards are worse than a
   * clean slate in a field test.
   */
  const setArrowsPerTarget = useCallback(
    (n: ArrowsPerTarget) => {
      setArrowsPerTargetState((prev) => {
        if (prev !== n) resetRound()
        return n
      })
    },
    [resetRound],
  )

  const goToRoundState = useCallback(
    (state: 'pre' | 'first' | 'mid' | 'last' | 'reconcile' | 'complete') => {
      resetRound()
      setRole((r) => (r === 'host' ? 'scorekeeper' : r))
      if (state === 'pre') {
        setArcherStage('lobby')
        setRoundPhase('active')
        setRouteIndex(0)
        return
      }
      setArcherStage('round')
      if (state === 'first') {
        setRouteIndex(0)
        setRoundPhase('active')
      } else if (state === 'mid') {
        setRouteIndex(21)
        setRoundPhase('active')
      } else if (state === 'last') {
        setRouteIndex(TOTAL_TARGETS - 1)
        setRoundPhase('active')
      } else if (state === 'reconcile') {
        setRouteIndex(TOTAL_TARGETS)
        setRoundPhase('reconcile')
      } else {
        setRouteIndex(TOTAL_TARGETS)
        setRoundPhase('complete')
      }
    },
    [resetRound],
  )

  // ── Account + screen navigation ───────────────────────────────────────────
  /** Lands an account on its home. Host accounts open on the host side. */
  const signIn = useCallback((type: AccountType) => {
    setAccountType(type)
    setAuthStage('signedIn')
    if (type === 'host') {
      setRole('host')
      setHostStage('dashboard')
    } else {
      setRole('scorekeeper')
      setArcherStage('home')
    }
  }, [])

  const signOut = useCallback(() => {
    setAuthStage('welcome')
    setViaInvite(false)
  }, [])

  /** Host accounts shoot too — this is the same account, other hat. */
  const switchView = useCallback((to: 'archer' | 'host') => {
    if (to === 'host') {
      setRole('host')
      setHostStage('dashboard')
    } else {
      setRole('scorekeeper')
      setArcherStage('home')
    }
  }, [])

  const jumpTo = useCallback(
    (screen: ScreenId) => {
      setReplay(null)
      setScorecardOpen(false)

      const hostStageFor = HOST_SCREEN_STAGE[screen]
      const wizardIndex = WIZARD_SCREENS.indexOf(screen)
      const registerStep = REGISTER_SCREEN_STEP[screen]

      if (screen === 'welcome' || screen === 'login' || screen === 'signupIntent' || screen === 'signupDetails' || screen === 'signupClub') {
        if (screen === 'signupClub') setSignupIntent('host')
        setAuthStage(screen)
        return
      }

      if (hostStageFor || wizardIndex >= 0 || screen === 'replayHost') {
        setAuthStage('signedIn')
        setAccountType('host')
        setRole('host')
        if (wizardIndex >= 0) {
          setHostStage('create')
          setWizardStep(wizardIndex)
        } else if (screen === 'replayHost') {
          setHostStage('live')
          const f = INITIAL_FLAGS[1]
          setReplay({ shot: flagShot(f), override: true })
        } else if (hostStageFor) {
          setHostStage(hostStageFor)
        }
        return
      }

      if (screen.startsWith('cam')) {
        if (screen === 'camArrive') enterCamera('arrive')
        else if (screen === 'camLive') enterCamera('live')
        else if (screen === 'camResult') enterCamera('result', 'hit')
        else if (screen === 'camResultLow') enterCamera('result', 'low')
        else if (screen === 'camResultMiss') enterCamera('result', 'miss')
        else if (screen === 'camResultMulligan') enterCamera('result', 'hit', 'mulligan')
        else enterCamera('summary')
        return
      }

      setAuthStage('signedIn')
      setRole((r) => (r === 'host' ? 'scorekeeper' : r))

      if (screen === 'replayHit' || screen === 'replayMiss' || screen === 'scorecard') {
        setArcherStage('round')
        setRoundScreen('archer')
        setRoundPhase('active')
        setRouteIndex((i) => (i < 5 || i >= TOTAL_TARGETS ? 21 : i))
        setScorecardOpen(true)
        if (screen !== 'scorecard') {
          const miss = screen === 'replayMiss'
          setReplay({
            shot: synthShot({
              id: miss ? 'demo:miss' : 'demo:hit',
              archerId: ME_ID,
              target: 24,
              arrow: 1,
              score: miss ? 0 : 10,
              capture: 'camera',
            }),
            override: false,
          })
        }
        return
      }

      if (registerStep) {
        setArcherStage('register')
        setRegStep(registerStep)
        return
      }
      if (screen === 'round') setRoundScreen('archer')
      setArcherStage(screen === 'archerHome' ? 'home' : (screen as ArcherStage))
    },
    [enterCamera],
  )

  const camScreen: ScreenId =
    camDone && cam.phase !== 'arrive'
      ? 'camSummary'
      : cam.phase === 'arrive'
        ? 'camArrive'
        : cam.phase === 'live'
          ? 'camLive'
          : cam.phase === 'summary'
            ? 'camSummary'
            : cam.pending?.missed
              ? 'camResultMiss'
              : cam.pending && cam.pending.confidence < LOW_CONFIDENCE
                ? 'camResultLow'
                : cam.demo === 'mulligan'
                  ? 'camResultMulligan'
                  : 'camResult'

  const currentScreen: ScreenId = replay
    ? role === 'host'
      ? 'replayHost'
      : replay.shot.missed
        ? 'replayMiss'
        : 'replayHit'
    : authStage !== 'signedIn'
      ? authStage
      : role === 'host'
        ? hostStage === 'dashboard'
          ? 'hostHome'
          : hostStage === 'create'
            ? WIZARD_SCREENS[wizardStep]
            : hostStage === 'published'
              ? 'hostPublished'
              : hostStage === 'registrations'
                ? 'hostRegistrations'
                : hostStage === 'live'
                  ? 'hostLive'
                  : 'hostResults'
        : archerStage === 'home'
          ? 'archerHome'
          : archerStage === 'register'
            ? regStep === 'choose'
              ? 'register'
              : regStep === 'confirm'
                ? 'registerConfirm'
                : regStep === 'pay'
                  ? 'registerPay'
                  : 'registerDone'
            : archerStage === 'round'
              ? roundPhase === 'active' && roundScreen === 'camera'
                ? camScreen
                : scorecardOpen
                  ? 'scorecard'
                  : 'round'
              : archerStage

  const fullReset = useCallback(() => {
    resetRound()
    setTournamentId('tomahawk')
    setTournamentBack('home')
    setRegisteredIds(REGISTERED_IDS)
    setRegStep('choose')
    setRegClass('adult')
    setWizardStep(0)
    setFlags(INITIAL_FLAGS)
    setMulligans({ allowed: true, perRound: 2 })
    setScorecardOpen(false)
    setAuthStage('signedIn')
    setAccountType('archer')
    setSignupIntent('archer')
    setViaInvite(false)
    setRole('scorekeeper')
    setHostStage('dashboard')
    setArcherStage('round')
    setRoundScreen('archer')
    setRoundPhase('active')
    setRouteIndex(21)
    setConnectivity('online')
    setMode('dual')
    setArrowsPerTargetState(TOURNAMENT.arrowsPerTarget)
    setShootingOrder('fixed')
    setMyPosition('next')
    setMismatchCount(3)
    setRegistered(true)
    setGroupFormed(true)
    setOrderLocked(true)
    setStartTarget(GROUP.startTarget)
  }, [resetRound])

  return {
    // account
    authStage,
    setAuthStage,
    accountType,
    setAccountType,
    signupIntent,
    setSignupIntent,
    viaInvite,
    setViaInvite,
    signIn,
    signOut,
    switchView,
    jumpTo,
    currentScreen,
    // stage
    role,
    setRole,
    hostStage,
    setHostStage,
    archerStage,
    setArcherStage,
    roundScreen,
    setRoundScreen,
    roundPhase,
    setRoundPhase,
    // context
    connectivity,
    setConnectivity,
    mode,
    setMode,
    arrowsPerTarget,
    setArrowsPerTarget,
    arrowSlots: slots,
    maxTargetScore,
    targetTotal,
    isTargetComplete,
    startTarget,
    setStartTarget,
    shootingOrder,
    setShootingOrder,
    myPosition,
    setMyPosition,
    scorekeeperIds,
    setScorekeeperIds,
    iAmScorekeeper,
    registered,
    setRegistered,
    groupFormed,
    setGroupFormed,
    orderLocked,
    setOrderLocked,
    // route
    route,
    targetAt,
    routeIndexOf,
    routeIndex,
    setRouteIndex,
    currentTarget,
    completedCount,
    remainingCount,
    recentTargets,
    // cards
    myArrows,
    otherArrows,
    setArrows,
    clearArrows,
    settleArrow,
    runningTotal,
    finalTotal,
    // roster
    groupArchers,
    activeArchers,
    unscored,
    scoredCount,
    canAdvance,
    isDnf,
    markDnf,
    wasShooting,
    // navigation
    advance,
    skipTarget,
    skipped,
    unresolvedSkips,
    resolveSkip,
    skipResolved,
    // transfer
    pendingTransferId,
    initiateTransfer,
    acceptTransfer,
    declineTransfer,
    // reconciliation
    mismatches,
    resolvedCount,
    totalDifferences,
    mismatchCount,
    setMismatchCount,
    // order
    order,
    turnIndex,
    myOrderIndex,
    // discovery + registration
    tournamentId,
    setTournamentId,
    tournamentBack,
    openTournament,
    registeredIds,
    completeRegistration,
    regStep,
    setRegStep,
    regDivision,
    setRegDivision,
    regClass,
    setRegClass,
    // host console
    wizardStep,
    setWizardStep,
    flags,
    acceptFlag,
    // mulligans, shots, replay
    mulligans,
    setMulligans,
    mulligansUsed,
    mulligansLeft,
    scorecardOpen,
    setScorecardOpen,
    shots,
    shotFor,
    replay,
    openReplay,
    closeReplay,
    overrideShot,
    // camera
    cam,
    camOrder,
    camTurns,
    camStep,
    camDone,
    currentTurn,
    targetShots,
    camStart,
    camStop,
    camSimulate,
    camConfirm,
    camMulligan,
    camSetAdjusting,
    camMoveMarker,
    camSetScore,
    camNextTarget,
    enterCamera,
    // demo
    goToRoundState,
    fullReset,
  }
}

export type Proto = ReturnType<typeof useProtoState>

const Ctx = createContext<Proto | null>(null)

export function PrototypeProvider({ children }: { children: ReactNode }) {
  const value = useProtoState()
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useProto(): Proto {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useProto must be used inside PrototypeProvider')
  return ctx
}

/** Convenience for screens that need the demo archer's identity. */
export function useMe() {
  return archerById(ME_ID)
}
