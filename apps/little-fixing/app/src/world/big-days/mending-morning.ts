import type { Brush } from '../art/paint'
import type { Dressing } from './on-the-day'
import { roundThing } from '../art/kit/shapes'
import { bag, bannerWide, cake, mugs, paintBanner, paintPartyFlags, paintPartyPole, paintPartyTable, urn } from '../art/kit/big-days'
import { box, CORAL, outlined, PLUM } from '../art/paint'
import { onTheDay } from './on-the-day'

/** Mending Morning, on the pavement outside the café: broken things this end, cake that end. */

const ID = 'mending-morning'

const TABLE = { x: 13 * 16, wide: 5 * 16 }
const TEA = { x: 8 * 16, wide: 3 * 16 }
const FEET = 13 * 16

/** The tin of odd screws, which has one more in it than it should. */
function tin(brush: Brush, x: number, y: number) {
  outlined(brush, '#4F8FCB', x, y - 5, 10, 8)
  roundThing(brush, '#C9CED8', x, y - 7, 10, 5)
  box(brush, PLUM, x + 3, y - 5, 1, 1)
  box(brush, PLUM, x + 6, y - 6, 1, 1)
}

/** Len’s. By the end of a bad morning there is not much of it left. */
function roll(brush: Brush, x: number, y: number) {
  roundThing(brush, '#E6D3A0', x, y - 6, 10, 9)
  roundThing(brush, CORAL, x + 3, y - 3, 4, 4)
}

const WORDS = ['MENDING MORNING']
const BANNER = bannerWide(WORDS)

export const mendingMorning: Dressing = {
  street: [
    onTheDay(ID, 'table', TABLE.x, FEET, {
      before: () => paintPartyTable(TABLE.wide, { up: 14, things: [[4, tin], [19, bag('#C98A4E')], [34, bag('#8B83B0')], [49, bag('#7FA66A')], [66, roll]] }),
      after: () => paintPartyTable(TABLE.wide, { up: 14, things: [[4, tin], [24, mugs], [66, roll]] }),
    }),
    onTheDay(ID, 'tea', TEA.x, FEET, { before: () => paintPartyTable(TEA.wide, { up: 20, things: [[3, urn], [19, cake]] }) }),
    // Tied to two poles behind the table, over Sunita’s head.
    onTheDay(ID, 'banner', TABLE.x + Math.floor((TABLE.wide - BANNER) / 2), FEET - 24, { before: () => paintBanner(WORDS, { tall: 52 }) }),
    onTheDay(ID, 'pole', TEA.x - 9, FEET - 16, { before: () => paintPartyPole(50) }),
    onTheDay(ID, 'flags', TEA.x - 6, FEET - 15, { before: () => paintPartyFlags(TABLE.x - TEA.x + 8, 7) }, { layer: 'over', at: () => ({ x: 0, y: -34 }) }),
  ],
}
