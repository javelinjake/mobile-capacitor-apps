import type { Hit } from '../run/types'
import type { MatDetails } from './types'
import { MAT } from '../numbers'

function isShanghai(hits: readonly Hit[]): boolean {
  return hits.some(({ number }) => (['single', 'double', 'treble'] as const).every(kind => hits.some(hit => hit.number === number && hit.kind === kind)))
}

/** Purple: they change the deal. */
export const LUCK_MATS = {
  shanghai: {
    name: 'Shanghai',
    text: 'Single, double and treble of one number wins the match',
    kind: 'luck',
    free: false,
    oneIsPlenty: true,
    wins: isShanghai,
  },
  wind: {
    name: 'Second wind',
    text: 'Once a match, a turn under 40 is thrown again',
    kind: 'luck',
    free: false,
    throwAgainUnder: MAT.secondWind.under,
  },
  house: {
    name: 'On the house',
    text: 'Targets are 8% lower',
    kind: 'luck',
    free: true,
    target: MAT.onTheHouse.target,
  },
  slate: {
    name: 'On the slate',
    text: 'Points over the target carry on, up to 60',
    kind: 'luck',
    free: false,
    slate: MAT.onTheSlate.upTo,
  },
  dog: {
    name: 'Dog leg',
    text: 'Missing the board scores 25',
    kind: 'luck',
    free: true,
    hit: hit => hit.kind === 'miss' ? { base: hit.base + MAT.dogLeg.points, times: 1 } : {},
  },
  regular: {
    name: 'The regular',
    text: 'Choose from four mats, not three',
    kind: 'luck',
    free: false,
    choices: MAT.theRegular.choices,
  },
  lock: {
    name: 'Lock-in',
    text: 'Lose once and play that match again',
    kind: 'luck',
    free: true,
    lives: MAT.lockIn.lives,
  },
  copy: {
    name: 'Copycat',
    text: 'Copies the last mat you picked before it',
    kind: 'luck',
    free: false,
    copies: true,
  },
  chalk: {
    name: 'Chalk dust',
    text: 'Every score rounds up to the next 10',
    kind: 'luck',
    free: true,
    oneIsPlenty: true,
    roundTo: MAT.chalkDust.roundTo,
  },
} satisfies Record<string, MatDetails>
