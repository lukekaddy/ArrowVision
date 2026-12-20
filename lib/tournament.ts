// ─────────────────────────────────────────────────────────────────────────────
// ArrowVision — field-test tournament configuration + mock data.
//
// Everything here is authored so the eventual product can support OTHER
// tournament shapes: the scoring profile, arrows-per-target, target count and
// governance policies are all data, never hardcoded into components.
// ─────────────────────────────────────────────────────────────────────────────

// ─── Scoring profile ─────────────────────────────────────────────────────────
// Tomahawk scores each arrow independently. These are the ONLY valid values.
export type ArrowValue = 11 | 10 | 8 | 5 | 0

export const ARROW_VALUES: ArrowValue[] = [11, 10, 8, 5, 0]

/** Highest single-arrow value — the basis for a target's maximum. */
export const MAX_ARROW_VALUE = 11

/**
 * How many arrows a tournament shoots at each target. Everything downstream —
 * entry UI, scorecard columns, reconciliation — is derived from this, so the
 * same round experience serves both formats.
 */
export type ArrowsPerTarget = 1 | 2

export function maxTargetScoreFor(arrowsPerTarget: ArrowsPerTarget): number {
  return MAX_ARROW_VALUE * arrowsPerTarget
}

/** The arrow slots in play, e.g. [1] for single-arrow, [1, 2] for two-arrow. */
export function arrowSlots(arrowsPerTarget: ArrowsPerTarget): (1 | 2)[] {
  return arrowsPerTarget === 1 ? [1] : [1, 2]
}

export const ARROW_LABELS: Record<ArrowValue, string> = {
  11: '11',
  10: '10',
  8: '8',
  5: '5',
  0: 'M',
}

export const ARROW_DESCRIPTIONS: Record<ArrowValue, string> = {
  11: 'Center 11',
  10: 'Ten ring',
  8: 'Body 8',
  5: 'Lower 5',
  0: 'Miss',
}

export function arrowColorVar(value: ArrowValue): string {
  if (value === 11) return 'var(--gold)'
  if (value >= 8) return 'var(--success)'
  if (value === 5) return 'var(--muted-foreground)'
  return 'var(--destructive)'
}

// ─── Tournament ──────────────────────────────────────────────────────────────
export type YardageMode = 'marked' | 'unmarked'
export type ScorekeeperPolicy = 'single' | 'dual' | 'group'
export type OrderGovernance = 'free' | 'host' | 'group'
export type StartingTargetPolicy = 'auto' | 'host' | 'group'

export const TOURNAMENT = {
  name: 'Tomahawk Marked Yardage 3-D',
  description:
    '42-target marked yardage course through the Tomahawk river bottoms. Two arrows per target, shoot your own pace.',
  date: 'October 18, 2026',
  registrationStart: '7:00 AM',
  startTime: '8:30 AM',
  location: 'Tomahawk Bowhunters Club — Millfield, OH',
  visibility: 'public' as 'public' | 'private',
  maxParticipants: 120,
  registered: 86,
  // Course
  courseName: 'Tomahawk Ridge Course',
  targets: 42,
  yardage: 'marked' as YardageMode,
  // Scoring
  arrowsPerTarget: 2 as ArrowsPerTarget,
  maxTargetScore: maxTargetScoreFor(2),
  mulligans: false,
  doeTags: false,
  // Group governance
  maxGroupSize: 5,
  allowArcherGroups: true,
  scorekeeperPolicy: 'dual' as ScorekeeperPolicy,
  orderGovernance: 'group' as OrderGovernance,
  startingTargetPolicy: 'group' as StartingTargetPolicy,
  // Published artifacts
  code: 'TMHK-26',
  registrationLink: 'arrowvision.app/t/TMHK-26',
}

export const TOTAL_TARGETS = TOURNAMENT.targets
export const MAX_TARGET_SCORE = TOURNAMENT.maxTargetScore

// ─── Home feeds ──────────────────────────────────────────────────────────────
// Both homes are organised by time — live, upcoming, past — because that is the
// question an archer or host is asking when they open the app.

export type ArcherUpcoming = {
  id: string
  name: string
  date: string
  location: string
  targets: number
  /** Registered shoots show the archer's division; open ones invite them in. */
  status: 'registered' | 'open'
  division?: string
  spotsLeft?: number
}

export type ArcherPast = {
  id: string
  name: string
  date: string
  score: number
  maxScore: number
  place: number
  divisionSize: number
  division: string
}

export const ARCHER_TOURNAMENTS: { upcoming: ArcherUpcoming[]; past: ArcherPast[] } = {
  upcoming: [
    {
      id: 'frost',
      name: 'Frostbite Indoor Qualifier',
      date: 'Jan 10, 2027',
      location: 'Millfield Field Club',
      targets: 20,
      status: 'registered',
      division: 'Open Pro',
    },
    {
      id: 'buckeye',
      name: 'Buckeye Winter Classic',
      date: 'Feb 7, 2027',
      location: 'Oak Hollow Archers',
      targets: 30,
      status: 'open',
      spotsLeft: 18,
    },
  ],
  past: [
    {
      id: 'summer',
      name: 'Summer Slam 3-D',
      date: 'Jul 12, 2026',
      score: 584,
      maxScore: 660,
      place: 3,
      divisionSize: 27,
      division: 'Open Pro',
    },
    {
      id: 'spring',
      name: 'Spring Thaw Marked',
      date: 'Apr 4, 2026',
      score: 791,
      maxScore: 924,
      place: 8,
      divisionSize: 31,
      division: 'Open Pro',
    },
  ],
}

/** What the host sees while their tournament is on the course. */
export const HOST_LIVE = {
  groupsOnCourse: 14,
  groupsSubmitted: 6,
  archersCheckedIn: 81,
  needsAttention: 1,
}

export const HOST_CLUB = {
  name: 'Tomahawk Bowhunters Club',
  location: 'Millfield, OH',
}

/** Other tournaments on the host's dashboard — enough to show real context. */
export const HOST_TOURNAMENTS = {
  upcoming: [
    {
      id: 'frost',
      name: 'Frostbite Indoor Qualifier',
      date: 'January 10, 2027',
      targets: 20,
      registered: 34,
      status: 'published' as 'draft' | 'published',
    },
    {
      id: 'thaw27',
      name: 'Spring Thaw Marked 2027',
      date: 'April 3, 2027',
      targets: 42,
      registered: 0,
      status: 'draft' as 'draft' | 'published',
    },
  ],
  past: [
    {
      id: 'summer',
      name: 'Summer Slam 3-D',
      date: 'July 12, 2026',
      targets: 30,
      registered: 112,
      status: 'published' as const,
    },
    {
      id: 'spring',
      name: 'Spring Thaw Marked',
      date: 'April 4, 2026',
      targets: 42,
      registered: 98,
      status: 'published' as const,
    },
  ],
}

// ─── Divisions + stakes ──────────────────────────────────────────────────────
// A shooter's division decides which colored stake (and therefore distance)
// they shoot from, so archers in one group face a target from different pegs.
export type StakeColor = 'blue' | 'red' | 'white' | 'yellow'

export const STAKE_COLORS: Record<StakeColor, { label: string; color: string }> = {
  blue: { label: 'Blue', color: 'oklch(0.62 0.17 250)' },
  red: { label: 'Red', color: 'oklch(0.64 0.22 25)' },
  white: { label: 'White', color: 'oklch(0.94 0.003 250)' },
  yellow: { label: 'Yellow', color: 'oklch(0.83 0.15 84)' },
}

export type Division = {
  id: string
  name: string
  stake: StakeColor
  yds: number
}

export const DIVISIONS: Division[] = [
  { id: 'open', name: 'Open Pro', stake: 'blue', yds: 45 },
  { id: 'bowhunter', name: 'Bowhunter', stake: 'red', yds: 35 },
  { id: 'womens', name: "Women's Open", stake: 'white', yds: 30 },
  { id: 'trad', name: 'Traditional', stake: 'yellow', yds: 25 },
]

export function divisionById(id: string): Division {
  return DIVISIONS.find((d) => d.id === id) ?? DIVISIONS[0]
}

// ─── Group + route ───────────────────────────────────────────────────────────
// A group does NOT start at target 1. This group starts at 17 and wraps:
// 17 → 18 → … → 42 → 1 → … → 16. Progress is therefore route-based, never
// derived from the raw target number.
export const GROUP = {
  number: 12,
  code: 'BOW-427',
  startTarget: 17,
  maxSize: TOURNAMENT.maxGroupSize,
}

/** Physical target number at a position in the group's route. */
export function targetAtRouteIndex(index: number): number {
  return ((GROUP.startTarget - 1 + index) % TOTAL_TARGETS) + 1
}

/** Where a physical target sits in this group's route (0 = their first). */
export function routeIndexOfTarget(target: number): number {
  return (target - GROUP.startTarget + TOTAL_TARGETS) % TOTAL_TARGETS
}

/** Every target in route order — the shape of the group's full scorecard. */
export const ROUTE: number[] = Array.from({ length: TOTAL_TARGETS }, (_, i) =>
  targetAtRouteIndex(i),
)

// ─── Archers ─────────────────────────────────────────────────────────────────
export type Archer = {
  id: string
  name: string
  firstName: string
  divisionId: string
  club?: string
}

export const ARCHERS: Archer[] = [
  { id: 'luke', name: 'Luke Kaddy', firstName: 'Luke', divisionId: 'open', club: 'Riverbend Archers' },
  { id: 'mara', name: 'Mara Ellison', firstName: 'Mara', divisionId: 'womens', club: 'Tomahawk Bowhunters' },
  { id: 'devon', name: 'Devon Pierce', firstName: 'Devon', divisionId: 'bowhunter', club: 'Oak Hollow' },
  { id: 'sana', name: 'Sana Rao', firstName: 'Sana', divisionId: 'trad', club: 'Riverbend Archers' },
  { id: 'cole', name: 'Cole Draper', firstName: 'Cole', divisionId: 'bowhunter', club: 'Millfield Field Club' },
]

/** The archer holding this device. */
export const ME_ID = 'luke'
export const ME = ARCHERS[0]

export function archerById(id: string): Archer {
  return ARCHERS.find((a) => a.id === id) ?? ARCHERS[0]
}

export function stakeFor(archerId: string) {
  const d = divisionById(archerById(archerId).divisionId)
  return { ...STAKE_COLORS[d.stake], yds: d.yds, division: d.name }
}

/** The two archers the group designated as scorekeepers (dual policy). */
export const DEFAULT_SCOREKEEPERS = ['luke', 'mara']
export const OTHER_SCOREKEEPER_ID = 'mara'
export const OTHER_SCOREKEEPER_NAME = 'Mara'
export const YOU_NAME = 'You'

// ─── Shooting order ─────────────────���────────────────────────────────────────
export type ShootingOrderMode = 'free' | 'fixed' | 'random' | 'highest'

export const SHOOTING_MODE_LABELS: Record<ShootingOrderMode, string> = {
  free: 'Free / Random',
  fixed: 'Fixed order',
  random: 'Random assigned',
  highest: 'Highest previous score first',
}

// ─── Seeded score history ────────────────────────────────────────────────────
// A field test can't require tapping through 42 targets, so completed targets
// are filled from a deterministic generator. Same archer + target + arrow
// always yields the same value, which makes the two scorekeepers' independent
// cards identical apart from the mismatches we inject on purpose.
function hash(seed: string): number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

// Per-archer shot distributions, so finishing totals differ believably.
const SKILL: Record<string, ArrowValue[]> = {
  luke: [11, 11, 11, 10, 10, 10, 10, 10, 8, 8, 5, 0],
  mara: [11, 11, 10, 10, 10, 10, 8, 8, 8, 5, 5, 0],
  devon: [11, 10, 10, 10, 8, 8, 8, 8, 5, 5, 5, 0],
  sana: [11, 10, 10, 8, 8, 8, 8, 5, 5, 5, 0, 0],
  cole: [10, 10, 8, 8, 8, 5, 5, 5, 5, 0, 0, 0],
}

function arrowFor(archerId: string, target: number, arrow: 1 | 2): ArrowValue {
  const table = SKILL[archerId] ?? SKILL.devon
  return table[hash(`${archerId}:${target}:${arrow}`) % table.length]
}

/** The value BOTH scorekeepers would record for a shot that went as recorded. */
export function seededArrow(archerId: string, target: number, arrow: 1 | 2): ArrowValue {
  return arrowFor(archerId, target, arrow)
}

// ─── Injected reconciliation mismatches ──────────────────────────────────────
// Real disagreements come from mishearing a called score. We seed a fixed,
// ordered list so the demo can request exactly 0, 1 or 3 differences.
export type MismatchSeed = {
  target: number
  archerId: string
  arrow: 1 | 2
  /** What the OTHER scorekeeper wrote down instead. */
  other: ArrowValue
}

export const MISMATCH_SEEDS: MismatchSeed[] = [
  { target: 24, archerId: 'luke', arrow: 1, other: 8 },
  { target: 33, archerId: 'mara', arrow: 2, other: 10 },
  { target: 19, archerId: 'devon', arrow: 1, other: 5 },
]

/**
 * Single-arrow equivalents. A dispute over "arrow 2" cannot exist in a
 * one-arrow format, so that case is replaced rather than dropped — the demo
 * still surfaces the same number of differences in either mode.
 */
export const SINGLE_MISMATCH_SEEDS: MismatchSeed[] = [
  { target: 24, archerId: 'luke', arrow: 1, other: 8 },
  { target: 33, archerId: 'mara', arrow: 1, other: 10 },
  { target: 19, archerId: 'devon', arrow: 1, other: 5 },
]

export function mismatchSeedsFor(arrowsPerTarget: ArrowsPerTarget): MismatchSeed[] {
  return arrowsPerTarget === 1 ? SINGLE_MISMATCH_SEEDS : MISMATCH_SEEDS
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
export type TargetArrows = { a1: ArrowValue | null; a2: ArrowValue | null }

export function entryKey(archerId: string, target: number): string {
  return `${archerId}:${target}`
}

/** Identifies a single disputed arrow the two scorekeepers have settled. */
export function agreementKey(
  archerId: string,
  target: number,
  arrow: 1 | 2,
): string {
  return `${archerId}:${target}:${arrow}`
}

/**
 * A target is only complete once every arrow the format requires is recorded.
 * In single-arrow tournaments `a2` is meaningless and stays null, so the arrow
 * count — never the shape of the object — decides completeness.
 */
export function isComplete(
  arrows: TargetArrows | undefined,
  arrowsPerTarget: ArrowsPerTarget,
): boolean {
  if (!arrows || arrows.a1 == null) return false
  return arrowsPerTarget === 1 || arrows.a2 != null
}

/** Derived, never stored — individual arrows remain the source of truth. */
export function targetTotal(
  arrows: TargetArrows | undefined,
  arrowsPerTarget: ArrowsPerTarget,
): number | null {
  if (!isComplete(arrows, arrowsPerTarget)) return null
  return arrows!.a1! + (arrowsPerTarget === 2 ? arrows!.a2! : 0)
}
