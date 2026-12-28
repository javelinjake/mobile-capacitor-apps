import type { Place, Sprite } from './types'
import { isIn } from '@ld/little-fixing-core'
import { HARBOUR_PICTURE, LAMPS } from '../art/harbour/ground'
import { streetLampGlow } from '../art/kit/street-things'
import { downBelowTheRoad } from './beach-ways'
import { LANTERN, lighthouse, pierEnd, sea } from './harbour-far'
import { isLightOn, isRedBoatIn } from './harbour-helpers'
import { lanternGlows, lanterns } from './harbour-lanterns'
import { chips, longQuay, magsCorner, oldQuay } from './harbour-quay'
import { tram } from './harbour-tram'

/** Everything on the quay you can stand behind, and the lamps. The sea first: it lies under all the rest. */

export const harbourSprites: Sprite[] = [...sea, ...chips, ...oldQuay, ...magsCorner, ...longQuay, ...lanterns, ...lighthouse, ...pierEnd, ...tram, ...downBelowTheRoad]

const { left, top } = HARBOUR_PICTURE
const inPicture = <Kind extends { x: number, y: number }>(glow: Kind) => ({ ...glow, x: Math.round(glow.x + left), y: Math.round(glow.y + top) })

export const harbourGlows: Place['glows'] = [
  ...LAMPS.map(([x, feet]) => streetLampGlow(x + left, feet + top)),
  ...[
    // Dov's window, Noor's door, and the lookout over it.
    { x: 56, y: 118, reach: { x: 50, y: 30 } },
    { x: 168, y: 120, reach: { x: 34, y: 28 } },
    { x: 192, y: 34, reach: { x: 26, y: 18 } },
    // The two boats, and the hatch of the chip shop.
    { x: 104, y: 246, reach: { x: 34, y: 24 }, when: isRedBoatIn },
    { x: 426, y: 185, reach: { x: 32, y: 22 } },
    { x: 258, y: 296, reach: { x: 58, y: 38 } },
    { x: 412, y: -8, reach: { x: 22, y: 16 } },
    { x: 262, y: 96, reach: { x: 28, y: 20 }, when: isIn('crane-switch'), breaksWith: 'crane-switch' },
    // Olwen's end.
    { x: 672, y: 270, reach: { x: 56, y: 44 }, when: isIn('big-wheel-gear') },
    { x: 738, y: 220, reach: { x: 74, y: 66 }, when: isIn('big-wheel-gear') },
    // And that.
    { x: LANTERN.x, y: LANTERN.y, reach: { x: 78, y: 62 }, when: isLightOn },
    { x: LANTERN.x, y: 120, reach: { x: 60, y: 96 }, when: isLightOn },
    ...lanternGlows,
  ].map(inPicture),
]
