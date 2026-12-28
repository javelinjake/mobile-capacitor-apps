import type { Moment } from '../places/types'
import type { Dressing } from './on-the-day'
import { haveBeenTo, isDressedFor } from '@ld/little-fixing-core'
import { FLAME, FLAMES_MOVE, paintFlame, paintGuyOutside, paintRackOutside, paintWarmth, WARMTH } from '../art/big-days/bonfire-night/on-the-map'
import { bannerWide, paintBanner } from '../art/kit/big-days'
import { onTheDay } from './on-the-day'

/** Bonfire Night: ten tubes in the sand, a guy with nothing on his head, and afterwards a fire where the bonfire has been growing. */

const ID = 'bonfire-night'
const WORDS = ['BONFIRE NIGHT']
const BANNER = bannerWide(WORDS)
/** Where the month puts the bonfire. It is 62 wide, and it has been getting taller since the first. */
const PILE = { middle: 98 + 31, feet: 496 }
const isBurning = ({ save }: Moment) => isDressedFor(save, ID) && haveBeenTo(save, ID)

export const bonfireNight: Dressing = {
  harbour: [
    onTheDay(ID, 'rack', 22 * 16, 10 * 16, { before: () => paintRackOutside(false), after: () => paintRackOutside(true) }),
    onTheDay(ID, 'guy', 25 * 16, 18 * 16, { before: () => paintGuyOutside(false), after: () => paintGuyOutside(true) }),
    onTheDay(ID, 'banner', 24 * 16 - Math.floor(BANNER / 2), 9 * 16 + 4, { before: () => paintBanner(WORDS, { tall: 42 }) }),
    {
      name: `big-${ID}-fire`,
      x: PILE.middle - FLAME.width / 2,
      feet: PILE.feet - 4,
      isLit: true,
      looks: look => paintFlame(Number(look)),
      // Seven pictures of it a second, and with things calm it is a painting of a fire.
      now: moment => isBurning(moment) ? String(moment.isCalm ? 0 : Math.floor(moment.now * 7) % FLAMES_MOVE) : null,
    },
    {
      name: `big-${ID}-warm`,
      x: PILE.middle - WARMTH.across,
      feet: PILE.feet + 44,
      isLit: true,
      looks: { plain: paintWarmth },
      now: moment => isBurning(moment) ? 'plain' : null,
    },
  ],
}
