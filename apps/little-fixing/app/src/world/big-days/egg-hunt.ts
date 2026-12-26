import type { eggGame } from '@ld/little-fixing-core'
import type { Sprite } from '../places/types'
import type { Dressing } from './on-the-day'
import { eggGame as game } from '@ld/little-fixing-core'
import { EGG, paintPeeping } from '../art/big-days/egg-hunt/eggs'
import { paintEggBox, paintRug } from '../art/big-days/egg-hunt/on-the-street'
import { cornerOf, SPOTS } from '../art/big-days/egg-hunt/where'
import { paintBanner } from '../art/kit/big-days'
import { onTheDay } from './on-the-day'

/** The Egg Hunt: Marta’s rug on the front, a box of real ones by the tomatoes, and the one that is still out there all year. */

const ID = 'egg-hunt'
const WORDS = ['EGG', 'HUNT']
/** These have gone by the evening, with whoever they were on, and nobody has noticed that either. */
const GOES_HOME = ['fitz-hat', 'arthur', 'sandwiches', 'egg-box', 'cakes']

/** The one that nobody found, wherever it was, until somebody falls over it next April. Under Fitz’s hat, it goes home with Fitz. */
function stillThere(room: eggGame.HidingPlace['room']): Sprite {
  const number = (place: string) => game.PLACES.findIndex(({ id }) => id === place)
  return {
    name: `big-${ID}-left`,
    x: 0,
    feet: 0,
    layer: 'over',
    looks: (look) => {
      const [place, kind] = look.split(' ') as [string, eggGame.EggKind]
      return paintPeeping(kind, number(place), SPOTS[place]!.peeps ?? EGG.height)
    },
    now: ({ save }) => {
      const egg = game.stillOut(save)
      return egg && game.placeOf(egg.place).room === room && !GOES_HOME.includes(egg.place) ? `${egg.place} ${egg.kind}` : null
    },
    at: ({ save }) => {
      const egg = game.stillOut(save)
      if (!egg)
        return { x: 0, y: 0 }
      const spot = SPOTS[egg.place]!
      return { x: cornerOf(spot).x, y: spot.feet }
    },
  }
}

export const eggHunt: Dressing = {
  street: [
    onTheDay(ID, 'rug', 13 * 16 - 4, 19 * 16, { before: () => paintRug(false), after: () => paintRug(true) }),
    onTheDay(ID, 'egg-box', 9 * 16 - 1, 11 * 16, { before: paintEggBox }),
    onTheDay(ID, 'banner', 312, 312, { before: () => paintBanner(WORDS, { tall: 30 }) }),
    stillThere('street'),
  ],
  garden: [stillThere('garden')],
}
