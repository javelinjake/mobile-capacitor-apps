import type { Moment } from '../places/types'
import type { Dressing } from './on-the-day'
import { haveBeenTo, isDressedFor } from '@ld/little-fixing-core'
import { paintChalk, paintFinishLine, paintGriddle, paintHungOne, paintLeftOne, paintPans } from '../art/big-days/pancake-race/on-the-street'
import { bannerWide, paintBanner } from '../art/kit/big-days'
import { onTheDay } from './on-the-day'

/** The Pancake Race, along the high street: pans, a griddle, five crosses on the ground, and a line to finish at. */

const ID = 'pancake-race'
const WORDS = ['FINISH']

/** Only once it has been run. */
const left = ({ save }: Moment) => isDressedFor(save, ID) && haveBeenTo(save, ID) ? 'after' : null
/** The middle of each cross. They are where the race flips: the same five every year. */
const CHALK = [[216, 220], [392, 220], [568, 220], [536, 284], [280, 284]] as const

export const pancakeRace: Dressing = {
  street: [
    onTheDay(ID, 'pans', 6 * 16 - 4, 13 * 16, { before: () => paintPans(6), after: () => paintPans(5) }),
    onTheDay(ID, 'griddle', 15 * 16 - 11, 13 * 16, { before: () => paintGriddle(8, 3), after: () => paintGriddle(3, 1) }),
    ...CHALK.map(([x, feet], index) => onTheDay(ID, `chalk-${index}`, x - 13, feet + 5, { before: paintChalk }, { sheet: `big-${ID}-chalk`, layer: 'floor' })),
    onTheDay(ID, 'line', 58, 290, { before: paintFinishLine }, { layer: 'floor' }),
    onTheDay(ID, 'banner', 64 - Math.floor(bannerWide(WORDS) / 2), 265, { before: () => paintBanner(WORDS, { tall: 40 }) }),
    // On a lamp, on the post box, on the bin, and over the railings.
    ...[[111, 156], [82, 141], [352, 312]].map(([x, feet], index) => onTheDay(ID, `left-${index}`, x!, feet!, { before: paintLeftOne }, { sheet: `big-${ID}-left`, layer: 'over', now: left })),
    onTheDay(ID, 'hung', 200, 316, { before: paintHungOne }, { layer: 'over', now: left }),
  ],
}
