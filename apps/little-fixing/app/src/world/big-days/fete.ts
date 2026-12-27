import type { Dressing } from './on-the-day'
import { paintBearStall, paintCakes, paintCushionStall, paintHooplaStall } from '../art/big-days/fete/on-the-front'
import { paintPartyFlags, paintPartyPole } from '../art/kit/big-days'
import { onTheDay } from './on-the-day'

/** The Fete, along the front: Len and his cushion, a bear, the hoopla and the cakes, with flags over all of it. */

const ID = 'fete'

const FEET = 18 * 16
/** Behind the tables, where the flags are tied. */
const POLES = FEET - 15
const [LEFT, RIGHT] = [4 * 16 - 5, 23 * 16 - 3]
const TALL = 74

export const fete: Dressing = {
  street: [
    onTheDay(ID, 'length', 4 * 16, FEET, { before: () => paintCushionStall(false), after: () => paintCushionStall(true) }),
    onTheDay(ID, 'bear', 9 * 16, FEET, { before: () => paintBearStall(false), after: () => paintBearStall(true) }),
    onTheDay(ID, 'hoopla', 14 * 16, FEET, { before: () => paintHooplaStall(false), after: () => paintHooplaStall(true) }),
    onTheDay(ID, 'cakes', 20 * 16, FEET, { before: () => paintCakes(false), after: () => paintCakes(true) }),
    onTheDay(ID, 'left-pole', LEFT, POLES, { before: () => paintPartyPole(TALL) }),
    onTheDay(ID, 'right-pole', RIGHT, POLES, { before: () => paintPartyPole(TALL) }),
    onTheDay(ID, 'flags', LEFT + 3, POLES + 1, { before: () => paintPartyFlags(RIGHT - LEFT, 12) }, { layer: 'over', at: () => ({ x: 0, y: -TALL + 21 }) }),
  ],
}
