// ─────────────────────────────────────────────────────────────────────────────
// ArrowVision — the product data model, as mock data.
//
//   Tournament → divisions, scoring rules (rings, arrows per target, mulligan
//   policy), targets (number, animal, yardage, map pin), groups (archers,
//   shooting order, current target).
//   Shot → archer, target, hit position, suggested score, confidence, final
//   score, source, missed flag, mulligan/replaced flags, clip URL.
//
// Everything is plain data so the real backend can replace it screen by screen.
// ─────────────────────────────────────────────────────────────────────────────
import {
  ARCHERS,
  DIVISIONS,
  seededArrow,
  type ArrowsPerTarget,
} from '@/lib/tournament'

function h(seed: string): number {
  let x = 2166136261
  for (let i = 0; i < seed.length; i++) {
    x ^= seed.charCodeAt(i)
    x = Math.imul(x, 16777619)
  }
  return x >>> 0
}
/** Deterministic 0–1 value for a seed. */
export function rand01(seed: string): number {
  return h(seed) / 4294967296
}

// ─── Scoring rules ───────────────────────────────────────────────────────────
export type RuleSetId = 'ibo' | 'asa' | 'custom'

export const RULE_PRESETS: Record<
  Exclude<RuleSetId, 'custom'>,
  { name: string; rings: number[]; blurb: string }
> = {
  ibo: { name: 'IBO', rings: [11, 10, 8, 5, 0], blurb: 'Center 11, ten ring, body 8, lower 5.' },
  asa: { name: 'ASA', rings: [14, 12, 10, 8, 5, 0], blurb: 'Bonus 14, twelve ring, ten ring, body 8, lower 5.' },
}

export const RULE_LABELS: Record<RuleSetId, string> = {
  ibo: 'IBO',
  asa: 'ASA',
  custom: 'Custom',
}

export type MulliganPolicy = { allowed: boolean; perRound: number }

/** The ring values the live Tomahawk round scores with. */
export const LIVE_RINGS = RULE_PRESETS.ibo.rings

// ─── Scoring zones on a target ───────────────────────────────────────────────
// Zones are concentric around the vitals — an approximation of a 3-D foam
// animal that is good enough to turn a hit position into a score and back.
export const TARGET_CENTER = { x: 54, y: 54 }
/** Height ÷ width of every target box. Keeps zones circular on screen. */
export const BOX_ASPECT = 1.25

export type Point = { x: number; y: number }

/** Outer radius of each scoring zone, as % of box width, innermost first. */
export function zoneRadii(zoneCount: number): number[] {
  return Array.from({ length: zoneCount }, (_, i) => 3.5 + 32.5 * Math.pow((i + 1) / zoneCount, 1.6))
}

function scoringZones(rings: number[]): number[] {
  return rings.filter((r) => r > 0).sort((a, b) => b - a)
}

export function scoreAt(p: Point, rings: number[]): number {
  const zones = scoringZones(rings)
  const radii = zoneRadii(zones.length)
  const d = Math.hypot(p.x - TARGET_CENTER.x, (p.y - TARGET_CENTER.y) / BOX_ASPECT)
  for (let i = 0; i < zones.length; i++) if (d <= radii[i]) return zones[i]
  return 0
}

function polar(r: number, angle: number): Point {
  return {
    x: Math.min(95, Math.max(5, TARGET_CENTER.x + r * Math.cos(angle))),
    y: Math.min(95, Math.max(5, TARGET_CENTER.y + r * BOX_ASPECT * Math.sin(angle))),
  }
}

/** A believable hit position for a score. */
export function pointForScore(score: number, rings: number[], seed: string): Point {
  const zones = scoringZones(rings)
  const radii = zoneRadii(zones.length)
  const angle = rand01(`${seed}:a`) * Math.PI * 2
  if (score <= 0 || !zones.includes(score)) {
    const outer = radii[radii.length - 1]
    return polar(outer + 9 + rand01(`${seed}:r`) * 12, angle)
  }
  const i = zones.indexOf(score)
  const inner = i === 0 ? 0 : radii[i - 1]
  return polar(inner + (radii[i] - inner) * (0.22 + 0.6 * rand01(`${seed}:r`)), angle)
}

// ─── Shots ───────────────────────────────────────────────────────────────────
export type ShotSource = 'auto' | 'manual' | 'override'

export type Shot = {
  id: string
  archerId: string
  target: number
  arrow: 1 | 2
  hit: Point
  suggestedScore: number
  /** 0–1. Below LOW_CONFIDENCE the app asks a human to look. */
  confidence: number
  finalScore: number
  source: ShotSource
  missed: boolean
  /** This shot is a mulligan re-shoot. */
  mulligan: boolean
  /** A mulligan replaced this shot; it stays in history. */
  replaced: boolean
  clipUrl: string
  overrideReason?: string
  capture: 'camera' | 'history'
}

export const LOW_CONFIDENCE = 0.7

export function synthShot(a: {
  id?: string
  archerId: string
  target: number
  arrow: 1 | 2
  score: number
  rings?: number[]
  mulligan?: boolean
  capture?: Shot['capture']
  confidence?: number
  hit?: Point
}): Shot {
  const id = a.id ?? `h:${a.archerId}:${a.target}:${a.arrow}`
  return {
    id,
    archerId: a.archerId,
    target: a.target,
    arrow: a.arrow,
    hit: a.hit ?? pointForScore(a.score, a.rings ?? LIVE_RINGS, id),
    suggestedScore: a.score,
    confidence: a.confidence ?? 0.9 + rand01(`${id}:c`) * 0.09,
    finalScore: a.score,
    source: 'auto',
    missed: a.score === 0,
    mulligan: a.mulligan ?? false,
    replaced: false,
    clipUrl: `https://clips.arrowvision.app/${id.replaceAll(':', '-')}.mp4`,
    capture: a.capture ?? 'history',
  }
}

export type CamScenario = 'hit' | 'low' | 'miss'

/** What the camera "sees" for the next arrow, for the three demo outcomes. */
export function simulateShot(a: {
  archerId: string
  target: number
  arrow: 1 | 2
  scenario: CamScenario
  nonce: number
  mulligan: boolean
  rings?: number[]
}): Shot {
  const rings = a.rings ?? LIVE_RINGS
  const id = `cam:${a.archerId}:${a.target}:${a.arrow}:${a.nonce}`
  const zones = scoringZones(rings)
  const radii = zoneRadii(zones.length)

  if (a.scenario === 'miss') {
    return synthShot({
      id, archerId: a.archerId, target: a.target, arrow: a.arrow, score: 0, rings,
      mulligan: a.mulligan, capture: 'camera', confidence: 0.88,
    })
  }
  if (a.scenario === 'low') {
    // Landed right on a ring line, partly hidden by the fletching.
    const angle = rand01(`${id}:a`) * Math.PI * 2
    const hit = polar(radii[1] - 0.7, angle)
    return synthShot({
      id, archerId: a.archerId, target: a.target, arrow: a.arrow, score: scoreAt(hit, rings),
      rings, hit, mulligan: a.mulligan, capture: 'camera', confidence: 0.55 + rand01(`${id}:c`) * 0.08,
    })
  }
  const seeded = seededArrow(a.archerId, a.target, a.arrow)
  // A "clean hit" demo should read as a confident vital hit, not a marginal one.
  const floor = zones[2] ?? zones[zones.length - 1]
  const score = seeded >= floor ? seeded : zones[1] ?? floor
  return synthShot({
    id, archerId: a.archerId, target: a.target, arrow: a.arrow, score, rings,
    mulligan: a.mulligan, capture: 'camera',
  })
}

/** Mulligans already used earlier in this round, so the policy has history. */
export const SEEDED_MULLIGANS: { archerId: string; target: number; arrow: 1 | 2 }[] = [
  { archerId: 'luke', target: 22, arrow: 1 },
  { archerId: 'devon', target: 20, arrow: 1 },
]

// ─── Course ──────────────────────────────────────────────────────────────────
export const ANIMALS = [
  'Whitetail Deer', 'Black Bear', 'Wild Turkey', 'Coyote', 'Javelina', 'Mule Deer',
  'Elk', 'Bobcat', 'Red Fox', 'Wild Boar', 'Moose', 'Gray Wolf', 'Mountain Lion', 'Pronghorn',
]

export type CourseTarget = {
  number: number
  animal: string
  /** Marked yardage from the unmarked-division stake. */
  yardage: number
  pin: Point | null
}

/** Pins follow a looping trail so the map reads like a real course. */
export function autoPin(index: number, count: number): Point {
  const t = (index / count) * Math.PI * 2 - Math.PI / 2
  return {
    x: Math.round((50 + 37 * Math.cos(t) * (1 + 0.1 * Math.sin(t * 5))) * 10) / 10,
    y: Math.round((50 + 35 * Math.sin(t) * (1 + 0.09 * Math.cos(t * 3))) * 10) / 10,
  }
}

export function buildCourse(count: number, seed: string): CourseTarget[] {
  return Array.from({ length: count }, (_, i) => ({
    number: i + 1,
    animal: ANIMALS[h(`${seed}:animal:${i}`) % ANIMALS.length],
    yardage: 15 + (h(`${seed}:yd:${i}`) % 9) * 5,
    pin: autoPin(i, count),
  }))
}

const courseCache = new Map<string, CourseTarget[]>()
export function courseFor(id: string, count: number): CourseTarget[] {
  const key = `${id}:${count}`
  let c = courseCache.get(key)
  if (!c) {
    c = buildCourse(count, id)
    courseCache.set(key, c)
  }
  return c
}

// ─── Divisions + classes ─────────────────────────────────────────────────────
export const CLASSES = [
  { id: 'adult', name: 'Adult', note: '18–54' },
  { id: 'senior', name: 'Senior', note: '55 and over' },
  { id: 'youth', name: 'Youth', note: 'Under 18' },
]

export function className(id: string): string {
  return CLASSES.find((c) => c.id === id)?.name ?? 'Adult'
}

// ─── Tournaments (Find) ──────────────────────────────────────────────────────
/** The prototype's "today" — the Tomahawk shoot is on the course right now. */
export const MOCK_TODAY = '2026-10-18'

export type TournamentInfo = {
  id: string
  name: string
  blurb: string
  dateISO: string
  dateLabel: string
  startTime: string
  location: string
  distanceMi: number
  ruleSet: RuleSetId
  rings: number[]
  targets: number
  arrowsPerTarget: ArrowsPerTarget
  mulligans: MulliganPolicy
  entryFee: number
  capacity: number
  registered: number
  divisionIds: string[]
  yardage: 'marked' | 'unmarked'
  host: string
}

const ALL_DIVS = DIVISIONS.map((d) => d.id)

export const TOURNAMENTS: TournamentInfo[] = [
  {
    id: 'tomahawk',
    name: 'Tomahawk Marked Yardage 3-D',
    blurb: 'Marked yardage through the Tomahawk river bottoms. Shoot your own pace.',
    dateISO: '2026-10-18', dateLabel: 'Oct 18, 2026', startTime: '8:30 AM',
    location: 'Tomahawk Bowhunters Club — Millfield, OH', distanceMi: 14,
    ruleSet: 'ibo', rings: RULE_PRESETS.ibo.rings, targets: 42, arrowsPerTarget: 2,
    mulligans: { allowed: true, perRound: 2 }, entryFee: 45, capacity: 120, registered: 86,
    divisionIds: ALL_DIVS, yardage: 'marked', host: 'Tomahawk Bowhunters Club',
  },
  {
    id: 'cedar',
    name: 'Cedar Creek Fall Classic',
    blurb: 'Relaxed fall shoot with house rules: a bonus ring on every bear.',
    dateISO: '2026-10-31', dateLabel: 'Oct 31, 2026', startTime: '9:00 AM',
    location: 'Cedar Creek Sportsmen — Athens, OH', distanceMi: 38,
    ruleSet: 'custom', rings: [12, 10, 8, 4, 0], targets: 24, arrowsPerTarget: 1,
    mulligans: { allowed: true, perRound: 1 }, entryFee: 30, capacity: 80, registered: 61,
    divisionIds: ['open', 'bowhunter', 'trad'], yardage: 'unmarked', host: 'Cedar Creek Sportsmen',
  },
  {
    id: 'ridgeline',
    name: 'Ridgeline ASA Open',
    blurb: 'ASA-sanctioned qualifier. Marked yardage, no mulligans.',
    dateISO: '2026-11-14', dateLabel: 'Nov 14, 2026', startTime: '8:00 AM',
    location: 'Ridgeline Outdoor Park — Zanesville, OH', distanceMi: 71,
    ruleSet: 'asa', rings: RULE_PRESETS.asa.rings, targets: 30, arrowsPerTarget: 1,
    mulligans: { allowed: false, perRound: 0 }, entryFee: 65, capacity: 150, registered: 149,
    divisionIds: ['open', 'bowhunter', 'womens'], yardage: 'marked', host: 'Ridgeline Outdoor Park',
  },
  {
    id: 'blackswamp',
    name: 'Black Swamp 3-D',
    blurb: 'Flat, fast and friendly. Great first tournament.',
    dateISO: '2026-11-28', dateLabel: 'Nov 28, 2026', startTime: '9:30 AM',
    location: 'Black Swamp Archery — Findlay, OH', distanceMi: 96,
    ruleSet: 'ibo', rings: RULE_PRESETS.ibo.rings, targets: 20, arrowsPerTarget: 1,
    mulligans: { allowed: true, perRound: 3 }, entryFee: 25, capacity: 60, registered: 22,
    divisionIds: ALL_DIVS, yardage: 'unmarked', host: 'Black Swamp Archery',
  },
  {
    id: 'frost',
    name: 'Frostbite Indoor Qualifier',
    blurb: 'Indoor foam course. Warm, dry and loud.',
    dateISO: '2027-01-10', dateLabel: 'Jan 10, 2027', startTime: '10:00 AM',
    location: 'Millfield Field Club — Millfield, OH', distanceMi: 9,
    ruleSet: 'ibo', rings: RULE_PRESETS.ibo.rings, targets: 20, arrowsPerTarget: 2,
    mulligans: { allowed: false, perRound: 0 }, entryFee: 40, capacity: 60, registered: 34,
    divisionIds: ['open', 'bowhunter', 'womens'], yardage: 'marked', host: 'Millfield Field Club',
  },
  {
    id: 'buckeye',
    name: 'Buckeye Winter Classic',
    blurb: 'Thirty targets through the frozen hollow. Hot cider at the turn.',
    dateISO: '2027-02-07', dateLabel: 'Feb 7, 2027', startTime: '9:00 AM',
    location: 'Oak Hollow Archers — Athens, OH', distanceMi: 42,
    ruleSet: 'asa', rings: RULE_PRESETS.asa.rings, targets: 30, arrowsPerTarget: 1,
    mulligans: { allowed: true, perRound: 2 }, entryFee: 50, capacity: 100, registered: 82,
    divisionIds: ALL_DIVS, yardage: 'unmarked', host: 'Oak Hollow Archers',
  },
]

export const REGISTERED_IDS = ['tomahawk', 'frost']

export function tournamentById(id: string): TournamentInfo {
  return TOURNAMENTS.find((t) => t.id === id) ?? TOURNAMENTS[0]
}

export function daysFromToday(dateISO: string): number {
  return Math.round((Date.parse(dateISO) - Date.parse(MOCK_TODAY)) / 86400000)
}

// ─── The field: everyone registered for the live shoot ───────────────────────
export type FieldArcher = {
  id: string
  name: string
  firstName: string
  club: string
  divisionId: string
  classId: string
  paid: 'paid' | 'pending' | 'comped'
  registeredOn: string
  group: number
}

const OTHER_NAMES = [
  'Ben Harlan', 'Priya Nair', 'Marcus Webb', 'Elena Ruiz', 'Tom Okafor', 'Hannah Vogel',
  'Jared Kline', 'Noor Haddad', 'Sam Whitfield', 'Lila Brandt', 'Owen Mercer', 'Tessa Quinn',
  'Rafael Ortiz', 'Greta Lindqvist', 'Dale Hutchins', 'Imani Brooks', 'Wes Calloway', 'Joy Tanaka',
  'Nate Pruitt', 'Maeve Doyle', 'Carlos Vega', 'Ruth Abernathy', 'Kofi Mensah', 'Ada Novak',
  'Gil Ferraro', 'Zoe Matsuda', 'Hugh Penrose', 'Dina Salcedo',
]
const OTHER_CLUBS = ['Riverbend Archers', 'Oak Hollow', 'Millfield Field Club', 'Tomahawk Bowhunters', 'Cedar Creek Sportsmen']
const DIV_CYCLE = ['open', 'bowhunter', 'womens', 'trad', 'bowhunter', 'open', 'womens']
const GROUP_CYCLE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14]

export const FIELD: FieldArcher[] = [
  ...ARCHERS.map((a, i) => ({
    id: a.id,
    name: a.name,
    firstName: a.firstName,
    club: a.club ?? 'Independent',
    divisionId: a.divisionId,
    classId: 'adult',
    paid: 'paid' as const,
    registeredOn: `Sep ${2 + i}`,
    group: 12,
  })),
  ...OTHER_NAMES.map((name, i) => {
    const id = `f-${name.split(' ')[0].toLowerCase()}`
    const cls = h(`${id}:cls`) % 9
    return {
      id,
      name,
      firstName: name.split(' ')[0],
      club: OTHER_CLUBS[i % OTHER_CLUBS.length],
      divisionId: DIV_CYCLE[i % DIV_CYCLE.length],
      classId: cls === 0 ? 'youth' : cls < 3 ? 'senior' : 'adult',
      paid: (i % 9 === 4 ? 'pending' : i % 11 === 6 ? 'comped' : 'paid') as FieldArcher['paid'],
      registeredOn: `Sep ${8 + (i % 18)}`,
      group: GROUP_CYCLE[i % GROUP_CYCLE.length],
    }
  }),
]

export function fieldArcherById(id: string): FieldArcher {
  return FIELD.find((a) => a.id === id) ?? FIELD[0]
}

/** What an archer would have shot through a number of targets. */
export function fieldScore(id: string, through: number, arrowsPerTarget: ArrowsPerTarget): number {
  let sum = 0
  for (let t = 1; t <= through; t++) {
    sum += seededArrow(id, t, 1)
    if (arrowsPerTarget === 2) sum += seededArrow(id, t, 2)
  }
  return sum
}

/** Groups are never in lockstep — each archer is a few targets either side. */
export function fieldThrough(id: string, base: number): number {
  if (base <= 0) return 0
  return Math.max(1, Math.min(42, base + (h(`${id}:off`) % 9) - 4))
}

// ─── Live control ────────────────────────────────────────────────────────────
export type LiveGroup = {
  number: number
  archerIds: string[]
  startTarget: number
  /** Targets finished. 42 means the card is in. */
  progress: number
}

export const LIVE_GROUPS: LiveGroup[] = Array.from({ length: 14 }, (_, i) => {
  const number = i + 1
  const submitted = [2, 5, 7, 9, 10, 14].includes(number)
  return {
    number,
    archerIds: FIELD.filter((a) => a.group === number).map((a) => a.id),
    startTarget: number === 12 ? 17 : 1 + i * 3,
    progress: submitted ? 42 : 6 + (h(`g${number}`) % 30),
  }
})

export function groupCurrentTarget(g: LiveGroup, total = 42): number | null {
  return g.progress >= total ? null : ((g.startTarget - 1 + g.progress) % total) + 1
}

export type FlagKind = 'disputed' | 'low-confidence'
export type FlagStatus = 'open' | 'accepted' | 'overridden'

export type FlagItem = {
  id: string
  groupNumber: number
  archerId: string
  target: number
  arrow: 1 | 2
  kind: FlagKind
  suggested: number
  confidence: number
  note: string
  status: FlagStatus
  resolvedScore?: number
}

export const INITIAL_FLAGS: FlagItem[] = [
  { id: 'fl1', groupNumber: 7, archerId: 'f-ben', target: 14, arrow: 1, kind: 'low-confidence', suggested: 10, confidence: 0.54, note: 'Arrow sits on the 10 / 8 line, fletching hides the nock.' },
  { id: 'fl2', groupNumber: 3, archerId: 'f-priya', target: 31, arrow: 1, kind: 'disputed', suggested: 8, confidence: 0.91, note: 'Archer says 10. Camera scored 8.' },
  { id: 'fl3', groupNumber: 12, archerId: 'devon', target: 19, arrow: 1, kind: 'disputed', suggested: 5, confidence: 0.83, note: 'Scorekeepers disagree: 5 vs 8.' },
  { id: 'fl4', groupNumber: 9, archerId: 'f-marcus', target: 6, arrow: 1, kind: 'low-confidence', suggested: 0, confidence: 0.48, note: 'Possible pass-through in heavy shade.' },
].map((f) => ({
  ...f,
  arrow: f.arrow as 1 | 2,
  kind: f.kind as FlagKind,
  status: 'open' as FlagStatus,
}))

export function flagShot(f: FlagItem): Shot {
  return synthShot({
    id: `flag:${f.id}`, archerId: f.archerId, target: f.target, arrow: f.arrow,
    score: f.suggested, capture: 'camera', confidence: f.confidence,
  })
}

// ─── Misc ────────────────────────────────────────────────────────────────────
export const CAMERA_IMAGE = '/images/welcome-range.png'

export function archerName(id: string): string {
  return ARCHERS.find((a) => a.id === id)?.name ?? fieldArcherById(id).name
}

/** Maps a hit to a square, zoomed crop of the camera image (for clip thumbnails). */
export function thumbCrop(hit: Point, zoom = 3): { backgroundSize: string; backgroundPosition: string } {
  // The 768×1376 photo is shown 4:5 with object-cover, so the box covers ~70% of its height.
  const windowFraction = BOX_ASPECT / (1376 / 768)
  const qx = hit.x / 100
  const qy = (1 - windowFraction) / 2 + (hit.y / 100) * windowFraction
  const imgH = zoom * (1376 / 768)
  const px = (qx * zoom - 0.5) / (zoom - 1)
  const py = (qy * imgH - 0.5) / (imgH - 1)
  return {
    backgroundSize: `${zoom * 100}% auto`,
    backgroundPosition: `${Math.min(100, Math.max(0, px * 100))}% ${Math.min(100, Math.max(0, py * 100))}%`,
  }
}

export function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}
