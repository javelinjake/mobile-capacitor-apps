import type { Brush } from '../paint'
import { hangingLampLit, wallLampLit } from '../kit/lamps'
import { oval } from '../kit/shapes'
import { streetLampLit } from '../kit/street-things'
import { box, picture, scatter } from '../paint'
import { CLOCK, HALL_LAMPS } from './building'
import { STATION_PICTURE } from './ground'

/** Daylight through a dirty glass roof, and what shines once it has gone. */

export const SUNBEAMS = { x: 112, feet: 180, width: 330, height: 196 }

/** Long pale slants from the roof down across the wall and out over the platform. Wider as they fall. */
export function paintSunbeams() {
  return picture(SUNBEAMS.width, SUNBEAMS.height, (brush) => {
    for (const [index, x] of [6, 74, 128, 214, 262].entries()) {
      const wide = [20, 13, 24, 18, 11][index]!
      for (let row = 0; row < SUNBEAMS.height; row++) {
        const left = x + Math.floor(row * 0.24)
        const across = wide + Math.floor(row * 0.1)
        // They fade out before the edge of the platform.
        const strength = row < 130 ? 0.17 : 0.17 * (1 - (row - 130) / 66)
        box(brush, `rgba(255, 246, 214, ${strength})`, left, row, across, 1)
        box(brush, `rgba(255, 246, 214, ${strength * 0.7})`, left + 3, row, across - 8, 1)
      }
    }
  })
}

/** Dust, in no hurry, 3 frames. */
export function paintMotes(frame: number) {
  return picture(SUNBEAMS.width, 150, (brush) => {
    for (let mote = 0; mote < 34; mote++) {
      const y = (Math.floor(scatter(mote, 381) * 150) + frame * 2) % 150
      const beam = [6, 74, 128, 214, 262][mote % 5]!
      const x = beam + 3 + Math.floor(y * 0.24) + Math.floor(scatter(mote, 382) * 14) + (frame === 1 ? 1 : 0)
      box(brush, mote % 3 === 0 ? '#FFFFFF' : 'rgba(255, 250, 225, 0.75)', x, y, 1, 1)
    }
  })
}

/** Where the lamp posts stand: their left edge and their feet. */
export const LAMPS = [[145, 176], [401, 176], [129, 320]] as const
/** Where the lighthouse is in the glass case. */
export const TINY_LIGHT = { x: 221, y: 47 }
export const TEA_LAMP = { x: 336, y: -14, drop: 26 }
export const DOOR_LAMP = { x: 653, y: 26 }

export function paintStationLit() {
  return picture(STATION_PICTURE.width, STATION_PICTURE.height, (brush) => {
    brush.translate(STATION_PICTURE.left, STATION_PICTURE.top)
    for (const [x, feet] of LAMPS)
      streetLampLit(brush, x, feet)
    for (const x of HALL_LAMPS)
      wallLampLit(brush, x, 10)
    hangingLampLit(brush, TEA_LAMP.x, TEA_LAMP.y, TEA_LAMP)
    boxWindows(brush)
    clockFace(brush)
    tinyVillage(brush)
  })
}

/** Somebody has left the light on in the signal box, in case. */
function boxWindows(brush: Brush) {
  for (let pane = 0; pane < 5; pane++) {
    const x = 364 + 9 + pane * 15
    box(brush, '#FFD98A', x + 1, 260, 12, 8)
    box(brush, '#FFF3C4', x + 1, 260, 6, 4)
  }
}

/** The clock has a light behind it. You can still see its hands. */
function clockFace(brush: Brush) {
  oval(brush, 'rgba(255, 226, 150, 0.5)', CLOCK.x + 5, CLOCK.y + 4, CLOCK.size - 11, CLOCK.size - 10)
  oval(brush, 'rgba(255, 246, 214, 0.45)', CLOCK.x + 9, CLOCK.y + 8, CLOCK.size - 19, CLOCK.size - 18)
}

/** Somebody is in, in all three houses, and the lighthouse is on. It has never once gone out. */
function tinyVillage(brush: Brush) {
  const { x, y } = TINY_LIGHT
  for (let along = 0; along < 13; along++) {
    const wide = 1 + Math.floor(along / 4)
    for (const side of [x - 3 - along, x + 2 + along])
      box(brush, `rgba(255, 236, 170, ${0.7 - along * 0.05})`, side, y - Math.floor(wide / 2), 1, wide)
  }
  box(brush, '#FFFFFF', x - 2, y - 1, 4, 3)
  for (const [house, down] of [[195, 57], [202, 59], [208, 56]] as const)
    box(brush, '#FFD98A', house, down, 1, 2)
}
