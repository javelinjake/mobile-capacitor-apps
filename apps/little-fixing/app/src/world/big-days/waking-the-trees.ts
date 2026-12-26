import type { Moment } from '../places/types'
import type { Dressing } from './on-the-day'
import { haveBeenTo, isDressedFor } from '@ld/little-fixing-core'
import { LAMP_POST, lampPostAt, paintLampPost, paintLampPostLit, paintLanternHalo, paintToastTable, paintTubs, TUBS } from '../art/big-days/waking-the-trees/in-the-snow'
import { bannerWide, paintBanner } from '../art/kit/big-days'
import { onTheDay } from './on-the-day'

/** Waking the Trees, in Joyce’s corner of the allotments: two trees in tubs, the old one by the shed, and lanterns to find your way by. */

const ID = 'waking-the-trees'

const FEET = 12 * 16
const TREES = { x: 30 * 16 - 8, feet: FEET }
const TOAST = { x: 21 * 16, wide: 2 * 16 }
/** On the old Bramley, which has always been there. */
const BRAMLEY = { x: 588, feet: 190 }
const WORDS = ['WAKE UP']

/** Only once they are awake. */
const awake = ({ save }: Moment) => isDressedFor(save, ID) && haveBeenTo(save, ID) ? 'after' : null

function post(x: number, feet: number, index: number) {
  return [
    onTheDay(ID, `post-${index}`, x, feet, { before: paintLampPost }, { sheet: `big-${ID}-post` }),
    onTheDay(ID, `post-lit-${index}`, x + lampPostAt.x, feet - LAMP_POST + lampPostAt.y, { before: paintLampPostLit }, { sheet: `big-${ID}-post-lit`, isLit: true }),
  ]
}

export const wakingTheTrees: Dressing = {
  allotments: [
    onTheDay(ID, 'trees', TREES.x, TREES.feet, { before: () => paintTubs(false), after: () => paintTubs(true) }),
    ...TUBS.map(({ lantern }, index) => onTheDay(ID, `lantern-${index}`, TREES.x + lantern.x - 9, TREES.feet - lantern.up + 13, { before: paintLanternHalo }, { sheet: `big-${ID}-lantern`, isLit: true, now: awake })),
    onTheDay(ID, 'lantern-old', BRAMLEY.x, BRAMLEY.feet, { before: paintLanternHalo }, { sheet: `big-${ID}-lantern`, isLit: true, now: awake }),
    onTheDay(ID, 'toast', TOAST.x, 13 * 16, { before: () => paintToastTable(TOAST.wide, 9), after: () => paintToastTable(TOAST.wide, 1) }),
    onTheDay(ID, 'banner', TOAST.x + Math.floor((TOAST.wide - bannerWide(WORDS)) / 2), 12 * 16 - 9, { before: () => paintBanner(WORDS, { tall: 40 }) }),
    // From the path to the trees, and on to the old one.
    ...post(20 * 16 + 14, 9 * 16 + 2, 0),
    ...post(26 * 16 + 3, 12 * 16 + 1, 1),
    ...post(35 * 16 + 3, 12 * 16 + 1, 2),
  ],
}
