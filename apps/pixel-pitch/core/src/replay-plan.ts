import type { MatchMoment, MomentCast, PlayedChance } from './commentary'
import type { MatchSide } from './match'
import type { ReplayFamily, ReplayFinish, ReplayVariation } from './replay-families'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { fittingVariations, PLAYED_FITS, REPLAY_FAMILIES } from './replay-families'

/**
 * The version of the replay description. A renderer shows a descriptor of a version it knows; one it does not (saved
 * by a newer app) falls back to the written report. Raise it only when an old renderer would draw a new descriptor
 * wrongly, not when a variation is added.
 */
export const REPLAY_VERSION = 1

/**
 * How one showing of a variation moves, each from -1 to 1: how quick the play is, where across the goal the shot goes,
 * how high it travels and the angle it comes from. The renderer keeps each within what the variation allows, so a goal
 * still goes in and a save is still a save.
 */
export interface ReplayParams {
  pace: number
  aim: number
  height: number
  angle: number
}

/**
 * Everything a renderer needs to show one chance, and nothing it could get wrong: the family and variation (chosen to
 * fit the commentary), who is involved, which way the attack goes and the movement. The frames are worked out on the
 * phone from this. The result is never in the animation's hands: `finish` is the match's.
 */
export interface ReplayDescriptor {
  version: number
  family: ReplayFamily
  variation: ReplayVariation
  finish: ReplayFinish
  /** Whose chance it is: an own goal is `for` the side it counts for. */
  attacking: MatchSide
  /** Attack towards the left-hand goal instead of the right. */
  mirrored: boolean
  cast: MomentCast
  played?: PlayedChance
  /** Seeds any small detail the renderer adds (a bounce, a celebration), so it is the same every time. */
  seed: string
  params: ReplayParams
}

const FINISH_OF: Record<'goal' | 'save' | 'miss', ReplayFinish> = { goal: 'goal', save: 'save', miss: 'miss' }

/**
 * Plans the replay of one chance from its commentary. The visual choices come from a random stream of their own
 * (`replay`, the match seed and the moment's id), so they never change the words or the result, and the same moment
 * always looks the same. Null for a moment that is not a chance, or a family the match could not show.
 */
/** What a match's replays should not repeat: the variations used so far in it, and those of recent matches. */
export interface ReplayHistory {
  used: Map<ReplayFamily, ReplayVariation[]>
  /** Recent matches' replays, newest first. */
  recent: ReadonlyArray<Pick<ReplayDescriptor, 'family' | 'variation'>>
}

/**
 * The variations to draw from: those that fit the words, then, where any are left, one not yet used in this match,
 * then one that is not either of the last two of its family in recent matches. Never one that does not fit.
 */
export function freshVariations(fits: readonly ReplayVariation[], family: ReplayFamily, history?: ReplayHistory): readonly ReplayVariation[] {
  if (!history)
    return fits
  const used = history.used.get(family) ?? []
  const unused = fits.filter(variation => !used.includes(variation))
  const pool = unused.length > 0 ? unused : fits
  const lastTwo = history.recent.filter(replay => replay.family === family).slice(0, 2).map(replay => replay.variation)
  const unseen = pool.filter(variation => !lastTwo.includes(variation))
  return unseen.length > 0 ? unseen : pool
}

export function planReplay(moment: MatchMoment, seed: string | number, history?: ReplayHistory): ReplayDescriptor | null {
  const { play, cast, side } = moment
  if (!play || !cast || !side || (moment.kind !== 'goal' && moment.kind !== 'save' && moment.kind !== 'miss'))
    return null
  const finish = FINISH_OF[moment.kind]
  if (REPLAY_FAMILIES[play.family].finish !== finish)
    return null
  const rng = createRng(hashSeed('replay', seed, moment.id))
  const fits = play.played ? [...PLAYED_FITS[play.played].fits] : fittingVariations(play.family, play.setup, play.outcome)
  const variation = rng.pick([...freshVariations(fits, play.family, history)])
  const between = () => Math.round((rng.next() * 2 - 1) * 1000) / 1000
  return {
    version: REPLAY_VERSION,
    family: play.family,
    variation,
    finish,
    attacking: side,
    mirrored: rng.next() < 0.5,
    cast: { ...cast },
    ...(play.played ? { played: play.played } : {}),
    seed: `${seed}:${moment.id}`,
    params: { pace: between(), aim: between(), height: between(), angle: between() },
  }
}
