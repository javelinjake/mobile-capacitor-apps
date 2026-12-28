import type { RoomId } from '@ld/little-fixing-core'
import type { Place, Sprite } from './types'
import { isIn } from '@ld/little-fixing-core'
import { streetLampGlow } from '../art/kit/street-things'
import { paintPier, paintPierLit } from '../art/pier/ground'
import { LAMPS, PIER_PICTURE, STRINGS, WHEEL } from '../art/pier/layout'
import { arcade } from './pier-arcade'
import { bits } from './pier-bits'
import { rides } from './pier-rides'
import { stall } from './pier-stall'
import { tram } from './pier-tram'
import { wheel } from './pier-wheel'
import { takeTurns } from './types'

const { left, top, width, height } = PIER_PICTURE
const inPicture = <Kind extends { x: number, y: number }>(glow: Kind) => ({ ...glow, x: Math.round(glow.x + left), y: Math.round(glow.y + top) })

/** The whole of it again, with the sea somewhere else. It lies on the first one, under everybody's feet. */
const sea: Sprite = {
  name: 'sea',
  x: -left,
  feet: height - top,
  layer: 'floor',
  looks: { moved: () => paintPier(1) },
  now: moment => takeTurns(moment, 2, 0.9) === 1 ? 'moved' : null,
}

const outside: Place = {
  paint: () => paintPier(0),
  paintLit: paintPierLit,
  picture: { x: -left, y: -top, width, height },
  bounds: { x: -32, y: -56, width: 1024, height: 408 },
  sprites: [sea, ...wheel, ...bits, ...stall, ...rides, ...tram],
  glows: [
    ...LAMPS.map(({ x, feet }) => streetLampGlow(x + left, feet + top)),
    ...[
      { x: WHEEL.x, y: WHEEL.y, reach: { x: 96, y: 92 } },
      { x: 200, y: 172, reach: { x: 58, y: 40 }, when: isIn('stall-pegs') },
      { x: 318, y: 112, reach: { x: 66, y: 44 } },
      { x: 441, y: 100, reach: { x: 62, y: 46 }, when: isIn('fair-organ-keys') },
      { x: 440, y: 184, reach: { x: 60, y: 36 } },
      { x: 553, y: 178, reach: { x: 46, y: 38 }, when: isIn('candyfloss-guard') },
      { x: 528, y: 72, reach: { x: 44, y: 62 } },
      { x: 696, y: 120, reach: { x: 92, y: 62 }, when: isIn('dodgem-corner') },
      ...STRINGS.map(({ from, to, y, sag }) => ({ x: (from + to) / 2, y: y + sag + 16, reach: { x: (to - from) / 2 + 8, y: 26 } })),
    ].map(inPicture),
  ],
}

export const pier = { pier: outside, arcade } satisfies Partial<Record<RoomId, Place>>
