import type { MatId } from '../mats/types'
import type { Match, Run } from './types'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { PUBS } from '../landlords/landlords'
import { copiedBy, matById, MATS, matsAtWork, partsOf, sum } from '../mats/mats'
import { RUN } from '../numbers'
import { MATCHES_IN_A_RUN } from './match'

/** The same seed always draws the same landlords. */
export function newRun(seed: number): Run {
  const rng = createRng(hashSeed(seed, 'landlords'))
  return { seed, match: 0, mats: [], landlords: PUBS.map(pub => rng.pick(pub.landlords)), slate: 0, livesUsed: 0 }
}

/** What may be offered: the free 20, or all 40. */
export type Shelf = 'free' | 'all'

function canBeOffered(run: Run, id: MatId, shelf: Shelf): boolean {
  const mat = matById(id)
  if (run.mats.includes(id) || (shelf === 'free' && !mat.free))
    return false
  // A Copycat with nothing to copy would be a wasted choice.
  return !mat.copies || copiedBy(run.mats, run.mats.length) !== null
}

export const choicesFor = (run: Run) => RUN.choices + sum(partsOf(matsAtWork(run.mats), 'choices'))

/**
 * The mats to pick from after a win. The shuffle depends only on the seed and the match, never on what was picked
 * before, so on tonight’s run everyone is dealt the same mats, less the ones they already have.
 */
export function offerFor(run: Run, shelf: Shelf): MatId[] {
  const ids = MATS.map(mat => mat.id).sort()
  return createRng(hashSeed(run.seed, 'mats', run.match))
    .shuffle(ids)
    .filter(id => canBeOffered(run, id, shelf))
    .slice(0, choicesFor(run))
}

/** On to the next match, with whatever the slate carries over. */
export function afterWinning(run: Run, match: Match): Run {
  const most = sum(partsOf(matsAtWork(run.mats), 'slate'))
  const slate = Math.max(0, Math.min(most, match.score - match.target))
  return { ...run, match: run.match + 1, slate }
}

export const isRunWon = (run: Run) => run.match >= MATCHES_IN_A_RUN

/** Whether a lost match can be played again. */
export const hasALifeLeft = (run: Run) => run.livesUsed < sum(partsOf(matsAtWork(run.mats), 'lives'))
