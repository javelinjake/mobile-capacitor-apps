import type { Save } from '@ld/little-fixing-core'
import type { Dressing } from './on-the-day'
import { hangsAtHome, haveBeenTo, isDressedFor, lanternGame } from '@ld/little-fixing-core'
import { paintByTheDoor, paintRail, paintSpill, paintSticks, paintWrensBench, RAIL_WIDE } from '../art/big-days/lantern-walk/on-the-map'
import { bannerWide, paintBanner } from '../art/kit/big-days'
import { onTheDay } from './on-the-day'

/** The Lantern Walk: a bench at the allotments, a rail on the quay, and yours by your front door from the next day on. */

const ID = 'lantern-walk'
const WORDS = ['LANTERN WALK']
const BANNER = bannerWide(WORDS)
const BENCH = { x: 24 * 16, feet: 20 * 16 }

/** Everybody’s, as it was that night: the look says whose year it is and what you drew, so that a new one is painted again. */
const hungOn = (save: Save) => haveBeenTo(save, ID) ? `${save.seed} ${save.day} ${save.lantern}` : null
function railFor(look: string) {
  const [seed, day, lantern] = look.split(' ')
  return { lantern: lanternGame.isLantern(lantern!) ? lantern! : lanternGame.EMPTY_PANE, walkers: lanternGame.walkersFor({ seed: Number(seed), day: Number(day) }) }
}
/** Its middle is where yours is, over the two tiles of it that you can stand at. */
const RAIL = { x: 26 * 16 - 104, feet: 18 * 16 }

export const lanternWalk: Dressing = {
  allotments: [
    onTheDay(ID, 'bench', BENCH.x - 2, BENCH.feet, { before: () => paintWrensBench(false), after: () => paintWrensBench(true) }),
    onTheDay(ID, 'sticks', 30 * 16 - 5, BENCH.feet, { before: () => paintSticks(false), after: () => paintSticks(true) }),
    onTheDay(ID, 'banner', BENCH.x + 32 - Math.floor(BANNER / 2), BENCH.feet - 30, { before: () => paintBanner(WORDS, { tall: 40 }) }),
  ],
  harbour: [
    {
      name: `big-${ID}-rail`,
      ...RAIL,
      looks: look => paintRail(look === 'before' ? null : railFor(look)),
      now: ({ save }) => isDressedFor(save, ID) ? hungOn(save) ?? 'before' : null,
    },
    {
      name: `big-${ID}-rail-lit`,
      ...RAIL,
      isLit: true,
      looks: look => paintRail(railFor(look), true),
      now: ({ save }) => isDressedFor(save, ID) ? hungOn(save) : null,
    },
    { name: `big-${ID}-spill`, x: RAIL.x + Math.floor(RAIL_WIDE / 2) - 90, feet: RAIL.feet + 22, isLit: true, looks: { plain: () => paintSpill(90, 34, 'amber', 0.3) }, now: ({ save }) => isDressedFor(save, ID) && haveBeenTo(save, ID) ? 'plain' : null },
  ],
  garden: [
    { name: 'your-lantern', x: 14 * 16 + 1, feet: 7 * 16 - 14, looks: look => paintByTheDoor(look, false), now: ({ save }) => hangsAtHome(save) ? save.lantern : null },
    { name: 'your-lantern-spill', x: 14 * 16 + 11 - 34, feet: 7 * 16 + 14, isLit: true, looks: { plain: () => paintSpill(34, 30, 'amber', 0.3) }, now: ({ save }) => hangsAtHome(save) ? 'plain' : null },
    { name: 'your-lantern-lit', x: 14 * 16 + 1, feet: 7 * 16 - 14, isLit: true, looks: look => paintByTheDoor(look, true), now: ({ save }) => hangsAtHome(save) ? save.lantern : null },
  ],
}
