import type { Brush } from '../paint'
import type { Ground } from './ground'
import type { Side } from './shapes'
import { box, PLUM, scatter } from '../paint'
import { stones, within } from './shapes'

/** The harbour wall and the edge of the pier: the stone you stand on, and the drop to the water. */

/** Big pale stones, 24 by 14. */
export const quayStone: Ground = (brush, x, y, width, height) => {
  stones(brush, x, y, width, height, { width: 24, height: 14 }, { gap: '#A299A8', faces: ['#B7ADBC', '#B7ADBC', '#B7ADBC', '#BCB3C1', '#B1A7B7'], light: '#CAC1CC' }, 131)
  within(brush, x, y, width, height, () => {
    for (let row = Math.floor(y / 14); row * 14 < y + height; row++) {
      for (let column = Math.floor(x / 24) - 1; column * 24 < x + width; column++) {
        const roll = scatter(column, row, 133)
        const left = column * 24 + (row % 2 === 0 ? 0 : 12)
        // A chip here, a mooring ring’s worth of rust there.
        if (roll < 0.12)
          box(brush, '#A299A8', left + 5 + Math.floor(roll * 90), row * 14 + 6, 3, 1)
        else if (roll < 0.2)
          box(brush, '#A89A9A', left + 9, row * 14 + 4, 2, 4)
      }
    }
  })
}

/** How much of the stone each edge covers, before any drop. */
const COPING = 6

/**
 * The edge of the quay, and where the water is. `below` is 6 of coping and then `drop` pixels of wall down to the water, from
 * y. `above`, `left` and `right` are the 6 pixels of the stone nearest the water.
 */
export function quayEdge(brush: Brush, x: number, y: number, long: number, water: Side, drop = 16) {
  if (water === 'below')
    return wallDown(brush, x, y, long, drop)
  if (water === 'above') {
    box(brush, '#DDD5DD', x, y, long, 1)
    box(brush, '#8F8799', x, y + 1, long, 4)
    box(brush, '#A299A8', x, y + 5, long, 1)
    return
  }
  box(brush, '#C6BCCB', x, y, COPING, long)
  box(brush, water === 'left' ? '#DDD5DD' : '#8F8799', water === 'left' ? x : x + COPING - 1, y, 1, long)
  box(brush, '#A299A8', water === 'left' ? x + COPING - 1 : x, y, 1, long)
  for (let joint = Math.ceil(y / 20) * 20; joint < y + long; joint += 20)
    box(brush, '#A299A8', x, joint, COPING, 1)
}

function wallDown(brush: Brush, x: number, y: number, width: number, drop: number) {
  box(brush, '#C6BCCB', x, y, width, COPING)
  box(brush, '#DDD5DD', x, y, width, 1)
  for (let joint = Math.ceil(x / 24) * 24; joint < x + width; joint += 24)
    box(brush, '#A299A8', joint, y + 1, 1, COPING - 1)
  const foot = y + COPING
  stones(brush, x, foot, width, drop, { width: 18, height: 7 }, { gap: '#5F5870', faces: ['#7E768C', '#7E768C', '#867E94', '#766E85'] }, 137)
  box(brush, '#5F5870', x, foot, width, 2)
  // Weed, as high as the tide comes.
  for (let across = Math.floor(x / 3) * 3; across < x + width; across += 3) {
    const tall = Math.min(drop, 3 + Math.floor(scatter(Math.floor(across / 3), 1, 139) * 4))
    within(brush, x, foot, width, drop, () => {
      box(brush, '#4A6E62', across, foot + drop - tall, 3, tall)
      box(brush, '#5E8A72', across, foot + drop - tall, 2, 1)
    })
  }
}

/**
 * The front of the pier: 5 of edge, then the legs in the shade under it, for `deep` more. Paint the sea first. Legs are 6 wide
 * and 32 apart.
 */
export function pierFront(brush: Brush, x: number, y: number, width: number, deep = 22) {
  box(brush, 'rgba(32, 18, 58, 0.45)', x, y + 5, width, Math.floor(deep * 0.45))
  box(brush, 'rgba(32, 18, 58, 0.24)', x, y + 5 + Math.floor(deep * 0.45), width, Math.floor(deep * 0.25))
  within(brush, x, y, width, deep + 5, () => {
    for (let leg = Math.floor(x / 32) * 32 + 12; leg < x + width; leg += 32)
      pile(brush, leg, y + 5, deep)
    // One beam from leg to leg.
    box(brush, PLUM, x, y + 8, width, 4)
    box(brush, '#7A5136', x, y + 9, width, 2)
  })
  box(brush, '#D9A877', x, y, width, 1)
  box(brush, '#A8764A', x, y + 1, width, 3)
  box(brush, PLUM, x, y + 4, width, 1)
  for (let joint = Math.ceil(x / 16) * 16; joint < x + width; joint += 16)
    box(brush, '#8D5D39', joint, y + 1, 1, 3)
}

/** One leg standing in the water, 6 wide, with the ring the water makes round it. */
export function pile(brush: Brush, x: number, y: number, tall: number) {
  box(brush, PLUM, x, y, 6, tall)
  box(brush, '#8A5A3C', x + 1, y, 4, tall)
  box(brush, '#A8764A', x + 1, y, 1, tall)
  box(brush, '#5B3F2F', x + 4, y, 1, tall)
  box(brush, '#4A6E62', x + 1, y + tall - 6, 4, 4)
  box(brush, '#5E8A72', x + 1, y + tall - 6, 2, 1)
  box(brush, '#D8F3F8', x - 1, y + tall - 1, 8, 1)
}
