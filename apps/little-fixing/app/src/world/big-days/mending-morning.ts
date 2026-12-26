import type { Dressing } from './on-the-day'
import { paintAllMended, paintBagsOut, paintTeaTable } from '../art/big-days/mending-morning/on-the-pavement'
import { bannerWide, paintBanner, paintPartyFlags, paintPartyPole } from '../art/kit/big-days'
import { onTheDay } from './on-the-day'

/** Mending Morning, on the pavement outside the café: broken things this end, cake that end. */

const ID = 'mending-morning'

const TABLE = { x: 13 * 16, wide: 5 * 16 }
const TEA = { x: 8 * 16, wide: 3 * 16 }
const FEET = 13 * 16

const WORDS = ['MENDING MORNING']
const BANNER = bannerWide(WORDS)

export const mendingMorning: Dressing = {
  street: [
    onTheDay(ID, 'table', TABLE.x, FEET, { before: () => paintBagsOut(TABLE.wide), after: () => paintAllMended(TABLE.wide) }),
    onTheDay(ID, 'tea', TEA.x, FEET, { before: () => paintTeaTable(TEA.wide) }),
    // Tied to two poles behind the table, over Sunita’s head.
    onTheDay(ID, 'banner', TABLE.x + Math.floor((TABLE.wide - BANNER) / 2), FEET - 24, { before: () => paintBanner(WORDS, { tall: 52 }) }),
    onTheDay(ID, 'pole', TEA.x - 9, FEET - 16, { before: () => paintPartyPole(50) }),
    onTheDay(ID, 'flags', TEA.x - 6, FEET - 15, { before: () => paintPartyFlags(TABLE.x - TEA.x + 8, 7) }, { layer: 'over', at: () => ({ x: 0, y: -34 }) }),
  ],
}
