import type { GoalType, MissType, SaveType } from './commentary-lines'

// The 27 kinds of chance a replay can show, and the three variations of each (the master plan's replay checklist).
// A family is the same name the commentary uses for a kind of goal, save or miss, so a moment's family is known as soon
// as its line is chosen. Which variations fit a line is written down beside the line's position in its pool: a line
// that says the ball went in off the post can only be shown by the variation that hits the post.

export type GoalFamily = GoalType | 'ownGoal'
export type ReplayFamily = GoalFamily | SaveType | MissType
export type ReplayVariation = 'A' | 'B' | 'C'
export type ReplayFinish = 'goal' | 'save' | 'miss'

export const VARIATIONS: readonly ReplayVariation[] = ['A', 'B', 'C']

export interface FamilyInfo {
  finish: ReplayFinish
  /** What a player calls it: "Tap-in", "Diving save". */
  name: string
  /** What happens in each of the three variations. */
  variations: Record<ReplayVariation, string>
}

const goal = (name: string, a: string, b: string, c: string): FamilyInfo => ({ finish: 'goal', name, variations: { A: a, B: b, C: c } })
const save = (name: string, a: string, b: string, c: string): FamilyInfo => ({ finish: 'save', name, variations: { A: a, B: b, C: c } })
const miss = (name: string, a: string, b: string, c: string): FamilyInfo => ({ finish: 'miss', name, variations: { A: a, B: b, C: c } })

export const REPLAY_FAMILIES: Record<ReplayFamily, FamilyInfo> = {
  tapIn: goal('Tap-in', 'Byline cutback', 'Low cross across goal', 'Near-post run ahead of defender'),
  curler: goal('Curler', 'Cut inside and bend far corner', 'Turn at edge of area', 'Curl in off the upright'),
  toePoke: goal('Toe poke', 'Tight angle at near post', 'Loose ball in a crowd', 'Between defender\'s legs'),
  volley: goal('Volley', 'First-time cross', 'Dropping clearance', 'Half-volley from a bounce'),
  solo: goal('Solo run', 'Beat an advancing defender', 'Slalom between two players', 'Round the keeper'),
  rebound: goal('Rebound', 'Keeper parry', 'Return off the post', 'Blocked shot recovered'),
  deflection: goal('Deflection', 'Defender\'s boot', 'Glancing shoulder', 'Wrong-footed keeper from a ricochet'),
  freeKick: goal('Free kick', 'Over the wall', 'Around the wall', 'Low shot beneath the wall'),
  penalty: goal('Penalty', 'Keeper sent the wrong way', 'High into the corner', 'Firm shot through the middle'),
  keeperError: goal('Keeper error', 'Spilled catch', 'Fumbled ground shot', 'Miscontrolled back-pass'),
  longShot: goal('Long shot', 'Rising drive', 'Skidding low shot', 'Dipping strike from distance'),
  chip: goal('Chip', 'Onrushing keeper', 'Tight-angle lob', 'Lifted over a diving goalkeeper'),
  backHeel: goal('Backheel', 'Near-post flick', 'Short corner routine', 'Improvised finish in a scramble'),
  corner: goal('Corner', 'Near-post finish', 'Short corner and strike', 'Crowded goalmouth scramble'),
  ownGoal: goal('Own goal', 'Failed clearance', 'Sliding interception', 'Deflected cross'),
  dive: save('Diving save', 'Low across goal', 'Mid-height full stretch', 'Powerful near-post drive'),
  fingertip: save('Fingertip save', 'Over the bar', 'Around the far post', 'Tipped onto the upright'),
  double: save('Double save', 'Parry and rebound', 'Legs followed by smother', 'Two different attackers'),
  smother: save('Smother', 'One-on-one', 'Through ball intercepted', 'Heavy touch collected'),
  claim: save('Claim', 'High cross', 'Crowded corner', 'Lofted free kick'),
  wide: miss('Wide', 'Across goal', 'Dragged near post', 'Curl just beyond the far post'),
  over: miss('Over', 'Rising long shot', 'Volley over', 'Close-range lift'),
  post: miss('Post', 'Outside of upright', 'Inside post and out', 'Rebound across the goalmouth'),
  bar: miss('Crossbar', 'Straight down and out', 'Up and over', 'Return into the area'),
  blocked: miss('Blocked', 'Sliding defender', 'Standing block', 'Last-ditch goal-line clearance'),
  scuffed: miss('Scuffed', 'Weak contact', 'Mis-hit bouncing ball', 'Loss of balance when shooting'),
  rounded: miss('Rounded keeper', 'Angle becomes too tight', 'Side netting', 'Open-goal miss'),
}

export const FAMILY_IDS = Object.keys(REPLAY_FAMILIES) as ReplayFamily[]

/** Which variations fit each line of a pool, by the line's position. A line left out fits all three. */
type Fits = Partial<Record<number, readonly ReplayVariation[]>>

interface FamilyFits {
  setup?: Fits
  outcome?: Fits
}

/**
 * The variations each commentary line can be shown with. Written against the lines in `commentary-lines.ts`, by their
 * position: change a line there and check its entry here (the commentary tests read every line against these).
 */
export const LINE_FITS: Record<ReplayFamily, FamilyFits> = {
  tapIn: { setup: { 1: ['A', 'B'] }, outcome: { 0: ['A'], 1: ['B'], 2: ['C'] } },
  curler: { setup: { 1: ['B', 'C'] }, outcome: { 0: ['A', 'B'], 1: ['C'], 2: ['A', 'B'] } },
  toePoke: { setup: { 0: ['B', 'C'], 2: ['B'] }, outcome: { 0: ['A', 'B'], 2: ['A', 'B'] } },
  volley: { setup: { 0: ['A', 'C'], 1: ['B', 'C'], 2: ['B', 'C'] }, outcome: { 0: ['A', 'B'], 1: ['C'], 2: ['A', 'B'] } },
  solo: { outcome: { 0: ['C'], 1: ['A', 'B'], 2: ['C'] } },
  // Every rebound line starts with the keeper's parry; B and C wait for lines of their own.
  rebound: { setup: { 0: ['A'], 1: ['A'], 2: ['A'], 3: ['B'], 4: ['C'] } },
  deflection: { outcome: { 0: ['A', 'B'], 1: ['A'], 2: ['C'] } },
  freeKick: { outcome: { 0: ['A'], 1: ['B'], 2: ['C'] } },
  penalty: { outcome: { 0: ['A'], 1: ['C'], 2: ['A'], 3: ['B'] } },
  keeperError: { setup: { 0: ['A', 'B'], 1: ['C'] }, outcome: { 1: ['B'], 2: ['A', 'C'] } },
  longShot: { outcome: { 0: ['C'], 1: ['A', 'B'], 2: ['A'] } },
  chip: { setup: { 0: ['A', 'C'] }, outcome: { 0: ['A', 'B'], 2: ['A', 'C'] } },
  backHeel: { setup: { 0: ['C'], 1: ['A', 'C'], 2: ['B'] }, outcome: { 1: ['A', 'B'], 2: ['C'] } },
  corner: { setup: { 0: ['B'], 1: ['A', 'C'], 2: ['B'] }, outcome: { 0: ['B'], 1: ['A'], 2: ['C'] } },
  ownGoal: { outcome: { 0: ['A'], 1: ['C'], 2: ['B'] } },
  dive: { outcome: { 0: ['A', 'B'], 1: ['B'], 2: ['A', 'C'] } },
  fingertip: { setup: { 0: ['A', 'B'], 1: ['B', 'C'] }, outcome: { 0: ['A', 'B'], 1: ['A'], 2: ['C'] } },
  double: { setup: { 0: ['C'], 2: ['A', 'C'] }, outcome: { 0: ['A', 'C'], 2: ['B'] } },
  smother: { setup: { 0: ['A', 'C'], 1: ['B'], 2: ['B', 'C'] }, outcome: { 0: ['A', 'C'], 1: ['A'], 2: ['B', 'C'] } },
  claim: { setup: { 0: ['A'], 1: ['A', 'B'], 2: ['C'] } },
  wide: { outcome: { 0: ['A', 'C'], 1: ['A', 'B'] } },
  over: { setup: { 0: ['A'], 1: ['B'], 2: ['C'] } },
  post: { outcome: { 2: ['B'] } },
  bar: { outcome: { 0: ['A', 'C'], 2: ['B', 'C'] } },
  blocked: { outcome: { 0: ['B'], 1: ['B', 'C'], 2: ['A'] } },
  scuffed: { setup: { 2: ['B'] }, outcome: { 0: ['A', 'C'], 1: ['A', 'B'] } },
  rounded: { outcome: { 0: ['A'], 1: ['B'], 2: ['C'] } },
}

/** A chance the manager played themselves, told in its own words: the family and the variations those words fit. */
export const PLAYED_FITS = {
  penalty: { family: 'penalty', fits: ['A'] },
  freekick: { family: 'freeKick', fits: ['A'] },
  dribble: { family: 'solo', fits: ['A', 'B'] },
  save: { family: 'smother', fits: ['A'] },
} as const satisfies Record<string, { family: ReplayFamily, fits: readonly ReplayVariation[] }>

/**
 * The variations that fit both lines of a chance. The finish decides when the two disagree: the outcome is what the
 * reader remembers, so a set-up that cannot meet it gives way.
 */
export function fittingVariations(family: ReplayFamily, setup: number | null, outcome: number | null): ReplayVariation[] {
  const fits = LINE_FITS[family]
  const byOutcome = (outcome !== null ? fits.outcome?.[outcome] : undefined) ?? VARIATIONS
  const bySetup = (setup !== null ? fits.setup?.[setup] : undefined) ?? VARIATIONS
  const both = byOutcome.filter(variation => bySetup.includes(variation))
  return both.length > 0 ? both : [...byOutcome]
}
