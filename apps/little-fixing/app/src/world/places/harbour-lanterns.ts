import type { Sprite } from './types'
import { isIn } from '@ld/little-fixing-core'
import { paintBunting, paintDancers, paintDrip, paintLadder, paintLanternsOnWater, paintMarketBoard, paintMast, paintSharers, paintStall } from '../art/harbour/market'
import { lanternsTall, paintFallenLanterns, paintLanterns, paintLanternsLit, paintQuayCrate } from '../art/kit/harbour-things'
import { bobs, isMarketOn, seeThrough, through, whileIt } from './harbour-helpers'
import { still } from './helpers'
import { takeTurns } from './types'

/** The lanterns, and what comes of them: Friday night. */

/** The middle of each mast, where it stands, and how tall it is. The short one is on the roof of the chip shop. */
const MASTS = [
  { name: 'hut', x: 286, feet: 252, tall: 32 },
  { name: 'jetty', x: 360, feet: 288 },
  { name: 'wall', x: 504, feet: 288 },
  { name: 'gates', x: 632, feet: 288 },
  { name: 'jetty-end', x: 409, feet: 143 },
  { name: 'sea-wall', x: 509, feet: 144 },
]

const QUAY = 224
const JETTY = 79
/** Twenty lanterns on five cables. `y` is where the cable is tied, and `water` is where theirs shine back at them. */
export const CABLES = [
  { from: 286, to: 360, y: QUAY, sag: 5, water: [292, 366] },
  { from: 360, to: 504, y: QUAY, sag: 7, water: [404, 510] },
  { from: 504, to: 632, y: QUAY, sag: 6, water: [562, 572] },
  { from: 409, to: 509, y: JETTY, sag: 6, water: [400, 510] },
  // Tied to the lighthouse, which has not been asked.
  { from: 509, to: 588, y: JETTY, sag: 5, water: [0, 0] },
] as const

const areUp = isIn('lantern-clips')

const cables = CABLES.flatMap(({ from, to, y, sag, water }, index): Sprite[] => {
  const wide = to - from
  const place = { x: from, feet: y + lanternsTall(sag), at: bobs(1.7, index * 0.6) }
  return [
    { name: `lanterns-${index}`, ...place, layer: 'over', part: 'lantern-clips', looks: { bare: () => paintLanterns(wide, sag, false), up: () => paintLanterns(wide, sag) }, now: ({ save }) => areUp(save) ? 'up' : 'bare' },
    still(`lanterns-lit-${index}`, place.x, place.feet, () => paintLanternsLit(wide, sag), { isLit: true, breaksWith: 'lantern-clips', at: place.at, now: whileIt(areUp) }),
    {
      name: `lanterns-water-${index}`,
      breaksWith: 'lantern-clips',
      x: from,
      feet: place.feet + 27,
      isLit: true,
      looks: look => paintLanternsOnWater(wide, sag, Number(look), x => from + x >= water[0] && from + x <= water[1]),
      now: moment => areUp(moment.save) ? String(takeTurns({ ...moment, now: moment.now + index * 0.3 }, 2, 0.8)) : null,
      alpha: () => 0.75,
    },
  ]
})

/** Off the bare cable, one at a time, all day. */
const drips = [{ x: 322, y: 230, late: 0 }, { x: 430, y: 232, late: 1.3 }, { x: 472, y: 231, late: 2.1 }, { x: 346, y: 227, late: 0.7 }].map(({ x, y, late }, index): Sprite => ({
  name: `drip-${index}`,
  sheet: 'drip',
  breaksWith: 'lantern-clips',
  x,
  feet: y + 5,
  layer: 'over',
  looks: { plain: paintDrip },
  now: moment => !areUp(moment.save) && (through(moment, 2.8, late) ?? 1) < 0.25 ? 'plain' : null,
  at: moment => ({ x: 0, y: Math.round(((through(moment, 2.8, late) ?? 0) * 4) ** 2 * 32) }),
}))

const mastSprites = MASTS.map(({ name, x, feet, tall = 68 }): Sprite => still(`mast-${name}`, x - 7, feet, () => paintMast(tall), { sheet: `mast-${tall}` }))

const notYet = whileIt(save => !areUp(save))

/** Under the cable: what Noor has put out for whoever comes to mend it. Then the board that says when. */
const byTheMast: Sprite[] = [
  still('fallen-lanterns', 303, 288, paintFallenLanterns, { breaksWith: 'lantern-clips', now: notYet }),
  still('ladder', 324, 288.1, paintLadder, { part: 'lantern-clips', now: notYet }),
  { name: 'market-board', x: 322, feet: 288, part: 'lantern-clips', looks: look => paintMarketBoard(Number(look)), now: moment => areUp(moment.save) ? String(takeTurns(moment, 2, 0.7)) : null },
  still('market-crate', 304, 288, () => paintQuayCrate('apples'), { breaksWith: 'lantern-clips', now: whileIt(areUp) }),
]

const isOn = whileIt(isMarketOn)
const STALLS = [
  { which: 'honey', tile: 19, keeper: 0 },
  { which: 'jumpers', tile: 26, keeper: 1 },
  { which: 'soup', tile: 30, keeper: 2 },
  { which: 'odds', tile: 34, keeper: 3 },
] as const

const market: Sprite[] = [
  ...STALLS.map(({ which, tile, keeper }): Sprite => still(`stall-${which}`, tile * 16 - 2, 357, () => paintStall(which, keeper), { now: isOn, alpha: seeThrough(tile, tile + 2, [19]) })),
  still('sharers', 497, 367, paintSharers, { now: isOn }),
  {
    name: 'dancers',
    x: 574,
    feet: 367,
    looks: look => paintDancers(Number(look)),
    now: moment => isMarketOn(moment.save) ? String(takeTurns(moment, 4, 0.4)) : null,
  },
  ...CABLES.slice(0, 3).map(({ from, to, y }, index): Sprite => still(`bunting-${index}`, from, y + 9, () => paintBunting(to - from, 3), { layer: 'over', now: isOn })),
]

export const lanterns: Sprite[] = [...mastSprites, ...cables, ...drips, ...byTheMast, ...market]

/** A pool under each cable, and one over each stall while it is there. In the map's pixels: whoever uses them moves them into the picture. */
export const lanternGlows = [
  ...CABLES.map(({ from, to, y }) => ({ x: (from + to) / 2, y: y + 34, reach: { x: (to - from) / 2 + 16, y: 36 }, when: areUp, breaksWith: 'lantern-clips' })),
  ...STALLS.map(({ tile }) => ({ x: tile * 16 + 24, y: 336, reach: { x: 44, y: 30 }, when: isMarketOn })),
]
