import type { Board } from '../board/types'
import type { MatDetails } from './types'
import { RED_NUMBERS } from '../board/board'
import { MAT } from '../numbers'

function widen(board: Board): Board {
  const wider: Record<number, number> = { ...board.wider }
  for (const number of MAT.fatTrebles.numbers)
    wider[number] = (wider[number] ?? 1) + MAT.fatTrebles.wider
  return { ...board, wider }
}

const goodNeighbours: readonly number[] = MAT.goodNeighbours.numbers

/** Green: they change the board. */
export const BOARD_MATS = {
  fat: {
    name: 'Fat trebles',
    text: 'Trebles 20, 1 and 5 are three times as wide',
    kind: 'board',
    free: true,
    board: widen,
  },
  doubles: {
    name: 'Fat doubles',
    text: 'The double ring is twice as wide',
    kind: 'board',
    free: true,
    board: board => ({ ...board, doubleFrom: board.doubleFrom - MAT.fatDoubles.deeper }),
  },
  bull: {
    name: 'Big bull',
    text: 'Both bull rings are twice as wide',
    kind: 'board',
    free: true,
    board: board => ({ ...board, bull: board.bull + MAT.bigBull.bull, outer: board.outer + MAT.bigBull.outer }),
  },
  seven: {
    name: 'Lucky sevens',
    text: '7s count as 27s',
    kind: 'board',
    free: true,
    hit: hit => hit.number === MAT.luckySevens.number ? { base: hit.base + MAT.luckySevens.more } : {},
  },
  swap: {
    name: 'Good neighbours',
    text: '1s and 5s count as 20s',
    kind: 'board',
    free: false,
    oneIsPlenty: true,
    hit: hit => goodNeighbours.includes(hit.number) ? { base: MAT.goodNeighbours.countAs } : {},
  },
  rim: {
    name: 'Lucky rim',
    text: 'Just missing the board counts as a double',
    kind: 'board',
    free: false,
    board: board => ({ ...board, edge: board.edge + MAT.luckyRim.further }),
  },
  low: {
    name: 'Low road',
    text: 'Numbers under 10 score triple',
    kind: 'board',
    free: false,
    times: hit => hit.number > 0 && hit.number < MAT.lowRoad.under ? MAT.lowRoad.times : 1,
  },
  red: {
    name: 'Red light',
    text: 'Red beds score 15 more',
    kind: 'board',
    free: false,
    add: hit => hit.kind === 'bull' || ((hit.kind === 'treble' || hit.kind === 'double') && RED_NUMBERS.has(hit.number)) ? MAT.redLight.more : 0,
  },
} satisfies Record<string, MatDetails>
