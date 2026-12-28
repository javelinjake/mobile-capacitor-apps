import type { Dressing } from './on-the-day'
import { paintMarrowTable, paintSoup, paintWinners } from '../art/big-days/marrow-show/on-the-allotments'
import { bannerWide, paintBanner, paintPartyFlags, paintPartyPole } from '../art/kit/big-days'
import { onTheDay } from './on-the-day'

/** The Marrow Show, on the grass past Fitz’s: a long white table, a board, some soup, and who it is all about on a banner. */

const ID = 'marrow-show'

const FEET = 21 * 16
/** Behind everybody who is standing behind the table. */
const POLES = 19 * 16 + 2
const TALL = 60
const BANNER = ['MARROW SHOW']
const [LEFT, BANNER_AT, RIGHT] = [21 * 16 + 4, 25 * 16 + 10, 34 * 16 + 4]
const BANNER_END = BANNER_AT + bannerWide(BANNER)

const string = (name: string, from: number, to: number) => onTheDay(ID, name, from, POLES, { before: () => paintPartyFlags(to - from, 4) }, { at: () => ({ x: 0, y: 15 - TALL }) })

export const marrowShow: Dressing = {
  allotments: [
    onTheDay(ID, 'table', 24 * 16, FEET, { before: () => paintMarrowTable(false), after: () => paintMarrowTable(true) }),
    onTheDay(ID, 'board', 34 * 16 - 4, FEET, { before: () => paintWinners(false), after: () => paintWinners(true) }),
    onTheDay(ID, 'soup', 16 * 16, FEET, { before: () => paintSoup(false), after: () => paintSoup(true) }),
    onTheDay(ID, 'left-pole', LEFT, POLES, { before: () => paintPartyPole(TALL) }),
    onTheDay(ID, 'right-pole', RIGHT, POLES, { before: () => paintPartyPole(TALL) }),
    string('left-flags', LEFT + 4, BANNER_AT + 2),
    string('right-flags', BANNER_END - 3, RIGHT + 2),
    onTheDay(ID, 'banner', BANNER_AT, POLES, { before: () => paintBanner(BANNER, { tall: TALL - 6 }) }),
  ],
}
