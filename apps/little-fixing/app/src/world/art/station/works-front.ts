import type { Brush } from '../paint'
import { wordsWide, write } from '../kit/letters'
import { windowOn } from '../kit/openings'
import { roof } from '../kit/roofs'
import { hangs, oval, within } from '../kit/shapes'
import { drainpipe, plinth, wall } from '../kit/walls'
import { box, CORAL, outlined, picture, PLUM, scatter, shade } from '../paint'

/** The end of Unit 4: a brick wall, the big iron door in it, and the name over the top that nobody can read. */

const WALL = { left: 536, top: -30, foot: 80 }
export const DOOR = { x: 588, width: 56, height: 62 }
export const NAME = { x: 554, y: 0, width: 124, height: 20 }

export function worksWall(brush: Brush) {
  const { left, top, foot } = WALL
  const width = 832 - left + 8
  shade(brush, left - 6, foot - 3, width, 8, 0.3)
  wall(brush, left, top, width, foot - top, 'works')
  plinth(brush, left + 1, foot - 7, width - 2, 'dark')
  roof(brush, left - 4, top - 26, width + 8, { kind: 'tin', deep: 28, lean: 4 })
  drainpipe(brush, left + 5, top, foot - top - 1)
  drainpipe(brush, 684, top, foot - top - 1)
  windowOn(brush, 562, 32, { width: 18, height: 24, panes: [2, 3], state: 'boarded', trim: '#CFC4B8' })
  for (const x of [700, 732, 764, 796])
    windowOn(brush, x, 16, { width: 20, height: 40, panes: [3, 6], state: x === 732 ? 'shut' : 'broken', trim: '#CFC4B8' })
  // The beam the letters are bolted to.
  outlined(brush, '#4B3A55', NAME.x - 2, NAME.y, NAME.width + 4, NAME.height)
  box(brush, '#6E5878', NAME.x - 1, NAME.y + 1, NAME.width + 2, 1)
}

/** Shut, it is iron sheets and rust. Open, it is wound up out of the way, and there is a dark place with one lamp on. */
export function paintWorksDoor(isOpen: boolean) {
  const { width, height } = DOOR
  return picture(width, height, (brush) => {
    outlined(brush, '#5A5280', 0, 0, width, height + 1)
    box(brush, '#7D74A8', 1, 1, width - 2, 1)
    if (isOpen) {
      box(brush, PLUM, 4, 5, 48, height - 5)
      box(brush, '#33284A', 5, 14, 46, height - 14)
      // The floor inside, going back into the dark, and a lamp left on.
      box(brush, '#4B3F63', 5, 46, 46, 16)
      box(brush, '#5A4C74', 5, 54, 46, 8)
      oval(brush, '#7A6684', 14, 48, 28, 12)
      oval(brush, '#A58A7E', 19, 50, 18, 8)
      box(brush, PLUM, 27, 14, 1, 9)
      box(brush, '#F2B53A', 24, 23, 7, 3)
      box(brush, '#FFF3C4', 25, 26, 5, 2)
      box(brush, '#463A5E', 7, 32, 11, 18)
      box(brush, '#463A5E', 39, 28, 10, 22)
      sheets(brush, 5, 8)
      box(brush, '#E9B13F', 4, 13, 48, 2)
      return
    }
    sheets(brush, 5, height - 5)
    // A bar across it, and a small notice that has given up.
    outlined(brush, '#6E3F31', 3, 34, 50, 6)
    box(brush, '#A8623F', 4, 35, 48, 1)
    outlined(brush, '#E7DCCB', 20, 20, 16, 11)
    for (const row of [23, 26])
      box(brush, '#8A6B4A', 22, row, row === 23 ? 11 : 7, 1)
  })
}

/** Iron sheets with rivets, and rust run down from them. */
function sheets(brush: Brush, y: number, height: number) {
  within(brush, 4, y, 48, height, () => {
    box(brush, '#A05B3D', 4, y, 48, height)
    for (let sheet = 0; sheet < 4; sheet++) {
      const x = 4 + sheet * 12
      box(brush, sheet % 2 === 0 ? '#B9714F' : '#AC6646', x, y, 11, height)
      box(brush, '#CF8B68', x, y, 1, height)
      for (let rivet = y + 4; rivet < y + height; rivet += 9) {
        box(brush, '#7F4530', x + 2, rivet, 2, 2)
        box(brush, '#7F4530', x + 8, rivet, 2, 2)
        box(brush, '#E3A27F', x + 2, rivet, 1, 1)
        if (scatter(sheet, rivet, 341) < 0.5)
          box(brush, '#8A4A33', x + 2, rivet + 2, 1, 4 + Math.floor(scatter(rivet, sheet, 342) * 6))
      }
    }
  })
}

/** The wheel on the wall that winds it, 22 by 32. The crank has snapped, or is on, with its grip going round. */
export function paintCrank(look: 'broken' | 'up' | 'down') {
  return picture(24, 34, (brush) => {
    // The chain up to the top of the door, and the box the gears are in.
    for (let link = 0; link < 8; link += 3)
      box(brush, '#98A1B3', 5, link, 2, 2)
    outlined(brush, '#5A5280', 0, 7, 17, 17)
    box(brush, '#7D74A8', 1, 8, 15, 1)
    for (const [x, y] of [[2, 9], [13, 9], [2, 20], [13, 20]] as const)
      box(brush, PLUM, x, y, 2, 2)
    oval(brush, PLUM, 3, 10, 11, 11)
    oval(brush, '#98A1B3', 4, 11, 9, 9)
    box(brush, PLUM, 7, 14, 3, 3)
    if (look === 'broken') {
      // The stub, and the rest of it on the ground.
      outlined(brush, '#B9714F', 8, 14, 7, 4)
      shade(brush, 6, 31, 16, 3)
      outlined(brush, '#B9714F', 7, 28, 14, 4)
      return
    }
    const y = look === 'up' ? 2 : 15
    for (let step = 0; step <= 11; step++)
      box(brush, PLUM, 7 + step, 13 + Math.round((y - 11) * step / 11), 4, 5)
    for (let step = 0; step <= 11; step++)
      box(brush, '#F2B53A', 8 + step, 14 + Math.round((y - 11) * step / 11), 2, 3)
    outlined(brush, CORAL, 17, y - 2, 6, 12)
    box(brush, '#FF9A86', 18, y - 1, 2, 9)
  })
}

const WORDS = 'Marlow Fixings'

/** The name over the door, 124 by 26: ivy all over it, or clean, with a glint that goes along it. */
export function paintName(look: string) {
  return picture(NAME.width, 34, (brush) => {
    const small = picture(wordsWide(WORDS), 5, letters => write(letters, WORDS, 0, 0, look === 'ivy' ? '#8C7E92' : '#F2C98A'))
    const left = Math.floor((NAME.width - small.width * 2) / 2)
    const dark = picture(small.width, 5, letters => write(letters, WORDS, 0, 0, PLUM))
    brush.drawImage(dark, left + 1, 6, small.width * 2, 10)
    brush.drawImage(small, left, 5, small.width * 2, 10)
    if (look === 'ivy')
      ivy(brush)
    else if (look !== 'clean')
      glint(brush, left + Number(look) * 26, 4)
  })
}

function glint(brush: Brush, x: number, y: number) {
  box(brush, '#FFFFFF', x, y - 2, 1, 5)
  box(brush, '#FFFFFF', x - 2, y, 5, 1)
}

/** Ivy, thick enough to make a word of it a guess. */
function ivy(brush: Brush) {
  const top = (x: number) => Math.round(scatter(Math.floor(x / 4), 351) * 5)
  const bottom = (x: number) => 17 + hangs((x % 41) / 41, 5) + Math.round(scatter(Math.floor(x / 3), 352) * 8)
  const isGap = (x: number) => [[16, 23], [57, 62], [95, 103]].some(([from, to]) => x >= from! && x <= to!)
  for (let x = 0; x < NAME.width; x++) {
    if (!isGap(x)) {
      box(brush, PLUM, x, top(x) - 1, 1, bottom(x) - top(x) + 2)
      box(brush, '#2F8A57', x, top(x), 1, bottom(x) - top(x))
    }
  }
  for (let leaf = 0; leaf < 90; leaf++) {
    const x = Math.floor(scatter(leaf, 353) * (NAME.width - 4))
    const y = top(x) + Math.floor(scatter(leaf, 354) * (bottom(x) - top(x) - 3))
    if (isGap(x) || isGap(x + 3))
      continue
    box(brush, leaf % 3 === 0 ? '#7FD48E' : '#48B06E', x, y, 3, 2)
    box(brush, '#1F6B45', x + 1, y + 2, 2, 1)
  }
}
