import type { Brush } from '../paint'
import type { Tone } from './colours'
import { box, CORAL, outlined, picture, PLUM, shade } from '../paint'
import { tones } from './colours'
import { roundThing } from './shapes'

/** Inside Len's tram. Its windows are in `windows.ts` and its floor is `FLOORS.slats`. */

/** A seat for two, 30 by 30: `down` it faces you, `up` you see the slatted back of it. Feet at the bottom. */
export function paintTramSeat({ facing = 'down', tone = 'teal' }: { facing?: 'up' | 'down', tone?: Tone } = {}) {
  return picture(30, 30, (brush) => {
    const cloth = tones(tone)
    const wood = tones('honey')
    shade(brush, 1, 26, 28, 4)
    for (const leg of [3, 23])
      outlined(brush, tones('iron').shade, leg, 20, 4, 9)
    outlined(brush, wood.shade, 0, 0, 30, 18)
    if (facing === 'up') {
      box(brush, wood.main, 1, 1, 28, 15)
      for (const slat of [5, 10])
        box(brush, wood.shade, 1, slat, 28, 1)
      box(brush, wood.light, 1, 1, 28, 1)
      outlined(brush, wood.shade, 0, 17, 30, 6)
    }
    else {
      box(brush, cloth.main, 2, 2, 26, 14)
      box(brush, cloth.light, 2, 2, 26, 1)
      box(brush, cloth.shade, 14, 3, 2, 13)
      outlined(brush, cloth.main, 0, 14, 30, 10)
      box(brush, cloth.light, 1, 15, 28, 3)
      box(brush, cloth.shade, 14, 15, 2, 8)
      box(brush, wood.main, 1, 21, 28, 2)
    }
    // The brass loop you hold on by.
    outlined(brush, tones('brass').main, 24, 0, 5, 3)
  })
}

/** The driver's end, 34 by 40: a dial, a bell, and Len's lever, or the stump of it. */
export function paintTramDrive({ hasLever = true, isPulled = false }: { hasLever?: boolean, isPulled?: boolean } = {}) {
  return picture(34, 40, (brush) => {
    const green = tones('teal')
    const brass = tones('brass')
    shade(brush, 1, 36, 32, 4)
    outlined(brush, green.main, 0, 14, 34, 24)
    box(brush, tones('honey').main, 1, 15, 32, 6)
    box(brush, tones('honey').light, 1, 15, 32, 1)
    box(brush, green.shade, 1, 34, 32, 3)
    outlined(brush, green.light, 4, 24, 26, 8)
    roundThing(brush, '#FFF3DC', 2, 7, 11, 11)
    box(brush, CORAL, 7, 9, 1, 4)
    // The drum the lever turns on.
    roundThing(brush, brass.main, 16, 11, 14, 8)
    box(brush, brass.light, 19, 13, 5, 1)
    if (hasLever) {
      const x = isPulled ? 27 : 20
      box(brush, PLUM, Math.min(22, x), 7, Math.abs(x - 22) + 3, 7)
      box(brush, '#C9CED8', x + 1, 3, 1, 10)
      box(brush, PLUM, x, 3, 1, 8)
      box(brush, PLUM, x + 2, 3, 1, 8)
      outlined(brush, CORAL, x - 2, 0, 7, 6)
      box(brush, '#F78E7C', x - 1, 1, 3, 1)
    }
    else {
      box(brush, PLUM, 21, 10, 4, 4)
      box(brush, '#C9CED8', 22, 10, 2, 3)
    }
  })
}

/** A brass rail with straps along the ceiling, `wide` by 13. Paint it high up, over the wall. `sway` is -1, 0 or 1. */
export function straps(brush: Brush, x: number, y: number, wide: number, sway = 0) {
  box(brush, PLUM, x, y, wide, 3)
  box(brush, tones('brass').main, x, y + 1, wide, 1)
  for (let strap = 8; strap < wide - 6; strap += 14) {
    box(brush, '#6E4530', x + strap, y + 3, 1, 5)
    // A loop you can see through.
    for (const [across, down, long, tall] of [[-2, 8, 5, 1], [-2, 9, 1, 3], [2, 9, 1, 3], [-2, 12, 5, 1]] as const)
      box(brush, '#6E4530', x + strap + sway + across, y + down, long, tall)
  }
}

/** A brass pole to hold, 8 by 50, feet at the bottom. */
export function paintPole() {
  return picture(8, 50, (brush) => {
    const brass = tones('brass')
    shade(brush, 0, 47, 8, 3)
    box(brush, PLUM, 2, 0, 4, 48)
    box(brush, brass.main, 3, 0, 2, 47)
    box(brush, brass.light, 3, 0, 1, 47)
    outlined(brush, brass.shade, 0, 45, 8, 4)
  })
}
