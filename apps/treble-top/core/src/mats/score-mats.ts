import type { MatDetails } from './types'
import { MAT } from '../numbers'

const isBull = (number: number) => number === 25

/** Gold: they change what a dart is worth. */
export const SCORE_MATS = {
  odd: {
    name: 'Odd job',
    text: 'Odd numbers score 12 more',
    kind: 'score',
    free: true,
    add: hit => hit.number % 2 === 1 && !isBull(hit.number) ? MAT.oddJob.more : 0,
  },
  even: {
    name: 'Even money',
    text: 'Even numbers score 8 more',
    kind: 'score',
    free: true,
    add: hit => hit.number > 0 && hit.number % 2 === 0 ? MAT.evenMoney.more : 0,
  },
  hat: {
    name: 'Hat trick',
    text: 'Three in a row in one number: 60 more',
    kind: 'score',
    free: true,
    bonus: (hit, hits) => {
      const run = hits.slice(-MAT.hatTrick.inARow)
      return hit.number > 0 && run.length === MAT.hatTrick.inARow && run.every(each => each.number === hit.number) ? MAT.hatTrick.more : 0
    },
  },
  clock: {
    name: 'Round the clock',
    text: 'Each new number in a match: 8 more',
    kind: 'score',
    free: false,
    bonus: (hit, hits) => hit.number > 0 && hits.filter(each => each.number === hit.number).length === 1 ? MAT.roundTheClock.more : 0,
  },
  again: {
    name: 'Same again',
    text: 'Hit the same number as last time: 14 more',
    kind: 'score',
    free: true,
    bonus: (hit, hits) => hit.number > 0 && hits.at(-2)?.number === hit.number ? MAT.sameAgain.more : 0,
  },
  trouble: {
    name: 'Treble trouble',
    text: 'Trebles count four times, not three',
    kind: 'score',
    free: false,
    hit: hit => hit.kind === 'treble' ? { times: hit.times + MAT.trebleTrouble.more } : {},
  },
  bubble: {
    name: 'Double bubble',
    text: 'Doubles count four times, not two',
    kind: 'score',
    free: false,
    hit: hit => hit.kind === 'double' ? { times: hit.times + MAT.doubleBubble.more } : {},
  },
  market: {
    name: 'Bull market',
    text: 'Each bull makes later darts score 12 more',
    kind: 'score',
    free: false,
    add: (_, { match }) => MAT.bullMarket.more * match.hits.filter(hit => isBull(hit.number)).length,
  },
  ton: {
    name: 'Ton up',
    text: 'A turn of 100 or more: 40 extra',
    kind: 'score',
    free: true,
    turn: score => score >= MAT.tonUp.from ? MAT.tonUp.more : 0,
  },
  change: {
    name: 'Small change',
    text: 'Singles score 6 more',
    kind: 'score',
    free: true,
    add: hit => hit.kind === 'single' || hit.kind === 'outer' ? MAT.smallChange.more : 0,
  },
  warm: {
    name: 'Warming up',
    text: 'Each dart in a match scores 2 more than the last',
    kind: 'score',
    free: true,
    add: (hit, { match }) => hit.number > 0 ? MAT.warmingUp.more * match.hits.length : 0,
  },
  finish: {
    name: 'Big finish',
    text: 'With 60 or less to get, darts score double',
    kind: 'score',
    free: false,
    times: (_, { match }) => match.target - match.score <= MAT.bigFinish.toGet ? MAT.bigFinish.times : 1,
  },
  pair: {
    name: 'Neat pair',
    text: 'Two darts in a row close together: 20 more',
    kind: 'score',
    free: false,
    bonus: (hit, hits) => {
      const before = hits.at(-2)
      return before && Math.hypot(before.x - hit.x, before.y - hit.y) < MAT.neatPair.within ? MAT.neatPair.more : 0
    },
  },
} satisfies Record<string, MatDetails>
