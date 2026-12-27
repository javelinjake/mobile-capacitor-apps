import type { Dressing } from './on-the-day'
import { regattaGame } from '@ld/little-fixing-core'
import { paintBoatsOnThePost, paintChips, paintCourseBuoy, paintCup, paintCupStand } from '../art/big-days/regatta/on-the-quay'
import { bannerWide, paintBanner, paintPartyFlags, paintPartyPole } from '../art/kit/big-days'
import { onTheDay } from './on-the-day'

/** The Regatta, off the long quay: the boats, a banner over them, somewhere to go round, and the prizes for first and last. */

const ID = 'regatta'

/** Along the edge of the quay, and high enough to be over the lanterns. */
const EDGE = 17 * 16 + 2
const TALL = 74
const BANNER = ['REGATTA']
const [LEFT, BANNER_AT, RIGHT] = [24 * 16 + 6, 29 * 16 + 4, 36 * 16 - 6]
const BANNER_END = BANNER_AT + bannerWide(BANNER, 2)

/** From one pole to the next. */
const string = (name: string, from: number, to: number) => onTheDay(ID, name, from, EDGE, { before: () => paintPartyFlags(to - from, 4) }, { at: () => ({ x: 0, y: 15 - TALL }) })

export const regatta: Dressing = {
  harbour: [
    onTheDay(ID, 'boats', 24 * 16 + 8, 18 * 16, { before: () => paintBoatsOnThePost(false), after: () => paintBoatsOnThePost(true) }),
    onTheDay(ID, 'cup', 22 * 16 - 1, 19 * 16, { before: () => paintCupStand(false), after: () => paintCupStand(true) }),
    onTheDay(ID, 'chips', 20 * 16, 21 * 16, { before: () => paintChips(false), after: () => paintChips(true) }),
    onTheDay(ID, 'near-buoy', 30 * 16, 15 * 16, { before: paintCourseBuoy }),
    onTheDay(ID, 'far-buoy', 27 * 16, 9 * 16, { before: paintCourseBuoy }),
    onTheDay(ID, 'left-pole', LEFT, EDGE, { before: () => paintPartyPole(TALL) }),
    onTheDay(ID, 'right-pole', RIGHT, EDGE, { before: () => paintPartyPole(TALL) }),
    string('left-flags', LEFT + 4, BANNER_AT + 2),
    string('right-flags', BANNER_END - 3, RIGHT + 2),
    onTheDay(ID, 'banner', BANNER_AT, EDGE, { before: () => paintBanner(BANNER, { size: 2, tall: TALL - 2 }) }),
  ],
  // On the top of the cupboard in your room, from the day you win it until the next one.
  bedroom: [{ name: 'regatta-cup', x: 19, feet: 131, looks: { still: paintCup }, now: ({ save }) => regattaGame.hasTheCup(save) ? 'still' : null, at: () => ({ x: 0, y: -52 }) }],
}
