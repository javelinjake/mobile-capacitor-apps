import type { Brush } from '../../paint'
import type { Shape } from './limbs'
import { paintPartyTable } from '../../kit/big-days'
import { line, oval, roundThing } from '../../kit/shapes'
import { box, CORAL, outlined, picture, PLUM, shade, YELLOW } from '../../paint'
import { grow, paintLimbs } from './limbs'

/** Waking the Trees as you come up to it: two small trees somebody has wheeled here in tubs, a pile of toast, and lanterns on sticks. */

const TALL = 58
/** Where each of the two stands, along three tiles, and where its lantern hangs: across, and up from the ground. */
export const TUBS = [
  { x: 17, lantern: { x: 29, up: 30 }, shape: { trunk: 17, thick: 6, reach: 14, forks: 3, spread: 0.75, salt: 5 } },
  { x: 48, lantern: { x: 60, up: 33 }, shape: { trunk: 19, thick: 6, reach: 14, forks: 3, spread: 0.68, salt: 19 } },
] as const satisfies readonly { x: number, lantern: { x: number, up: number }, shape: Shape }[]

/** 64 across: 8 over at each side of its three tiles. */
export function paintTubs(isAwake: boolean): HTMLCanvasElement {
  return picture(66, TALL, (brush) => {
    for (const { x, lantern, shape } of TUBS) {
      shade(brush, x - 12, TALL - 4, 25, 4, 0.3)
      const grown = grow(x, TALL - 11, shape)
      paintLimbs(brush, grown, !isAwake)
      if (isAwake) {
        for (const tip of grown.tips)
          box(brush, tip.x % 2 === 0 ? '#A5DE8C' : '#FBC9DB', tip.x, tip.y - 1, 2, 2)
      }
      // The branch its lantern is on.
      line(brush, PLUM, x + 2, TALL - lantern.up + 1, lantern.x, TALL - lantern.up - 2, 2)
      paintSmallLantern(brush, lantern.x - 3, TALL - lantern.up, isAwake)
      outlined(brush, '#A2683A', x - 9, TALL - 13, 19, 12)
      box(brush, '#98A1B3', x - 8, TALL - 9, 17, 1)
      box(brush, '#98A1B3', x - 8, TALL - 4, 17, 1)
      outlined(brush, '#4A3028', x - 10, TALL - 14, 21, 4)
    }
  })
}

function paintSmallLantern(brush: Brush, x: number, y: number, isLit: boolean) {
  box(brush, PLUM, x + 3, y - 1, 1, 2)
  outlined(brush, isLit ? '#FFE9A8' : '#7C87A8', x, y + 1, 7, 8)
  box(brush, PLUM, x + 1, y + 1, 5, 1)
  if (isLit)
    box(brush, YELLOW, x + 3, y + 4, 1, 3)
}

/** A lantern alight, over the dark: a ring of warm round it, and the flame. 18 by 18. */
export function paintLanternHalo(): HTMLCanvasElement {
  return picture(18, 18, (brush) => {
    oval(brush, 'rgba(255, 226, 150, 0.22)', 0, 0, 18, 18)
    oval(brush, 'rgba(255, 226, 150, 0.3)', 3, 3, 12, 12)
    outlined(brush, '#FFE9A8', 6, 5, 7, 8)
    box(brush, YELLOW, 8, 7, 3, 4)
    box(brush, '#FFFFFF', 9, 8, 1, 2)
  })
}

export const LAMP_POST = 24
/** Where the light is in the picture of the post. */
export const lampPostAt = { x: -4, y: 16 }

/** A lantern on a stick, stuck in the snow. 10 by 24. */
export function paintLampPost(): HTMLCanvasElement {
  return picture(10, LAMP_POST, (brush) => {
    shade(brush, 1, 21, 8, 3, 0.3)
    outlined(brush, '#7A4A33', 3, 9, 4, 14)
    outlined(brush, '#FFE9A8', 1, 1, 8, 9)
    box(brush, PLUM, 2, 1, 6, 2)
    box(brush, YELLOW, 4, 5, 2, 3)
  })
}

export function paintLampPostLit(): HTMLCanvasElement {
  return picture(18, 18, (brush) => {
    oval(brush, 'rgba(255, 226, 150, 0.2)', 0, 0, 18, 18)
    oval(brush, 'rgba(255, 226, 150, 0.32)', 3, 3, 12, 12)
    box(brush, '#FFE9A8', 6, 6, 6, 6)
    box(brush, '#FFFFFF', 8, 7, 2, 4)
  })
}

/** A jug of last year’s juice, and the toast, in a pile that is nine high until the robins have been. */
export function paintToastTable(wide: number, slices: number): HTMLCanvasElement {
  return paintPartyTable(wide, {
    up: 20,
    things: [
      [4, (brush, x, y) => {
        outlined(brush, '#4F8FCB', x, y - 8, 7, 10)
        box(brush, '#9CC6EE', x + 1, y - 7, 1, 8)
        box(brush, PLUM, x - 2, y - 6, 2, 1)
        box(brush, PLUM, x - 2, y - 5, 1, 4)
      }],
      [15, (brush, x, y) => {
        for (let slice = 0; slice < slices; slice++) {
          outlined(brush, '#E9B479', x + slice % 2, y - slice * 2, 11, 4)
          box(brush, '#C98A4E', x + 1 + slice % 2, y + 2 - slice * 2, 9, 1)
        }
        // The first of the robins.
        const top = y - slices * 2 + 2
        roundThing(brush, '#7A5A48', x + 3, top - 6, 7, 7)
        box(brush, CORAL, x + 4, top - 4, 3, 3)
        box(brush, PLUM, x + 5, top - 5, 1, 1)
        box(brush, YELLOW, x + 2, top - 4, 1, 1)
      }],
    ],
  })
}
