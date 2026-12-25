import type { Brush } from '../paint'
import { oval } from '../kit/shapes'
import { box, outlined, picture, PLUM, shade } from '../paint'

/** The sheep. They have been up here longer than anybody and have formed a view. */

const WOOL = { light: '#FFFDF4', face: '#F3EBDC', shade: '#D5CABB' }
const FACE = '#4A4057'

function fleece(brush: Brush, x: number, y: number, wide: number, tall: number) {
  oval(brush, PLUM, x, y, wide, tall)
  oval(brush, WOOL.shade, x + 1, y + 1, wide - 2, tall - 2)
  oval(brush, WOOL.face, x + 1, y + 1, wide - 3, tall - 5)
  // Curls, along the top and down the side.
  for (let curl = 0; curl * 5 < wide - 8; curl++) {
    box(brush, PLUM, x + 5 + curl * 5, y + (curl % 2), 2, 1)
    box(brush, WOOL.light, x + 5 + curl * 5, y + 2 + (curl % 2), 3, 2)
    box(brush, WOOL.shade, x + 6 + curl * 5, y + 6 + (curl % 2) * 2, 2, 1)
  }
}

function head(brush: Brush, x: number, y: number, isBlinking: boolean) {
  outlined(brush, FACE, x, y, 9, 10)
  box(brush, '#63577A', x + 1, y + 1, 7, 2)
  // Ears out to the sides, and a tuft between them.
  outlined(brush, FACE, x - 3, y + 1, 4, 4)
  outlined(brush, FACE, x + 8, y + 1, 4, 4)
  outlined(brush, WOOL.face, x + 1, y - 3, 7, 5)
  box(brush, WOOL.light, x + 2, y - 2, 4, 1)
  for (const eye of [x + 2, x + 5]) {
    box(brush, isBlinking ? '#2F2740' : '#FFFFFF', eye, y + 4, 2, 2)
    if (!isBlinking)
      box(brush, PLUM, eye + 1, y + 4, 1, 2)
  }
}

/** Standing and looking at you, 28 by 24. `chewing` moves its chin. */
export function paintSheep(look: 'looking' | 'chewing' | 'blinking') {
  return picture(28, 24, (brush) => {
    shade(brush, 2, 20, 25, 4, 0.3)
    for (const leg of [6, 11, 18, 22])
      box(brush, PLUM, leg, 17, 2, 6)
    fleece(brush, 2, 3, 26, 17)
    head(brush, 3, 7, look === 'blinking')
    box(brush, look === 'chewing' ? '#8E7FA3' : '#7A6B90', look === 'chewing' ? 5 : 6, 15, 3, 1)
  })
}

/** Lying down, 32 by 20, and the cat lies on it. It has decided to allow this. */
export function paintSheepLying(isBlinking: boolean) {
  return picture(36, 20, (brush) => {
    shade(brush, 2, 16, 34, 4, 0.3)
    fleece(brush, 6, 2, 30, 17)
    head(brush, 3, 6, isBlinking)
    box(brush, '#7A6B90', 6, 14, 3, 1)
  })
}

/** Head down in the grass, 30 by 22, two frames. */
export function paintSheepGrazing(frame: number) {
  return picture(30, 22, (brush) => {
    shade(brush, 2, 18, 27, 4, 0.3)
    for (const leg of [11, 15, 22, 25])
      box(brush, PLUM, leg, 15, 2, 6)
    outlined(brush, FACE, 2 + frame, 10, 9, 8)
    outlined(brush, FACE, 7, 7 + frame, 4, 4)
    box(brush, '#63577A', 4 + frame, 11, 5, 1)
    box(brush, '#FFFFFF', 5 + frame, 13, 1, 1)
    box(brush, '#93D67D', 1 + frame * 2, 17, 3, 1)
    fleece(brush, 7, 1, 22, 16)
  })
}

/** All that can be seen of one that is hiding behind a rock: 20 by 12. Now and then it checks. */
export function paintSheepHiding(isLooking: boolean) {
  return picture(22, isLooking ? 17 : 11, (brush) => {
    fleece(brush, 1, isLooking ? 7 : 2, 20, 16)
    if (isLooking)
      head(brush, 7, 4, false)
  })
}
