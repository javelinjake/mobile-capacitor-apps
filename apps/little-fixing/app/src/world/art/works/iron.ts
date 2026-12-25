import type { Brush } from '../paint'
import { tones } from '../kit/colours'
import { wordsWide, write, writeMiddle } from '../kit/letters'
import { hangs, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade } from '../paint'
import { INNER } from './shape'

/** The big iron things: the old gear, the name over the inside door, the columns between the bays and their chains. */

const GOLD = tones('brass')
const STONE = { light: '#D5CDD6', main: '#A9A1B4', shade: '#817A94', dark: '#5C5474' }

const SIZE = 62
const TEETH = 18

/** Number one, on its plinth, 72 by 82. It has not turned for as long as anybody will talk about. */
export function paintOldGear() {
  return picture(72, 82, (brush) => {
    shade(brush, 0, 76, 72, 6, 0.3)
    plinth(brush)
    // The back of it, a little to the right, so that it is as thick as a doorstep.
    gear(brush, 8, 2, () => '#6E4F22')
    gear(brush, 5, 1, (out, turn) => {
      if (out > 25.5)
        return Math.sin(turn) < -0.2 ? GOLD.light : GOLD.main
      if (out > 20)
        return out > 24 ? GOLD.dark : Math.cos(turn + 0.8) < 0 ? GOLD.main : GOLD.shade
      return out < 8.5 ? GOLD.light : Math.sin(turn) < 0 ? GOLD.main : GOLD.shade
    })
    // The hole in the middle, with the key still in it.
    roundThing(brush, '#5A5280', 30, 26, 12, 12)
    box(brush, '#8B83B0', 33, 28, 4, 2)
    box(brush, PLUM, 35, 24, 3, 4)
  })
}

/** The gear at 0, 0: a rim with teeth, six spokes and a hub, with the line round all of it. */
function gear(brush: Brush, x: number, y: number, colour: (out: number, turn: number) => string) {
  const isMetal = (across: number, down: number) => {
    const out = Math.hypot(across, down)
    const turn = Math.atan2(down, across)
    const tooth = Math.cos(turn * TEETH) > -0.05
    if (out > (tooth ? 31 : 27.5) || out < 5)
      return false
    if (out > 20 || out < 9.5)
      return true
    const spoke = Math.abs(((turn / Math.PI * 3 + 6.5) % 1) - 0.5) * out * Math.PI / 3
    return spoke < 3.2
  }
  for (let down = 0; down < SIZE; down++) {
    for (let across = 0; across < SIZE; across++) {
      const [a, d] = [across - SIZE / 2 + 0.5, down - SIZE / 2 + 0.5]
      if (!isMetal(a, d))
        continue
      const isEdge = !isMetal(a - 1, d) || !isMetal(a + 1, d) || !isMetal(a, d - 1) || !isMetal(a, d + 1)
      box(brush, isEdge ? PLUM : colour(Math.hypot(a, d), Math.atan2(d, a)), x + across, y + down, 1, 1)
    }
  }
}

function plinth(brush: Brush) {
  outlined(brush, STONE.shade, 2, 66, 68, 14)
  box(brush, STONE.main, 3, 67, 66, 5)
  box(brush, STONE.light, 3, 67, 66, 1)
  outlined(brush, STONE.shade, 10, 55, 52, 13)
  box(brush, STONE.main, 11, 56, 50, 4)
  box(brush, STONE.light, 11, 56, 50, 1)
  for (const crack of [18, 51])
    box(brush, STONE.dark, crack, 73, 1, 5)
  // The plate.
  outlined(brush, GOLD.main, 22, 68, 28, 10)
  box(brush, GOLD.light, 23, 69, 26, 1)
  writeMiddle(brush, 'No. 1', 22, 71, 28, PLUM)
}

/** The wall over the inside door with the name on it, so that you walk in under it. 176 by 54, feet at the foot of the wall. */
export function paintNameBoard() {
  const { gap, tall } = INNER
  return picture(144, tall + 8, (brush) => {
    brush.translate(-(gap.x - 56), 8)
    // The lintel, and the posts it stands on.
    box(brush, '#463A66', gap.x, 0, gap.wide, 6)
    box(brush, '#D3CCC2', gap.x, 6, gap.wide, 13)
    shade(brush, gap.x, 17, gap.wide, 3, 0.4)
    for (const post of [gap.x - 4, gap.x + gap.wide]) {
      box(brush, PLUM, post - 1, 4, 6, tall - 4)
      box(brush, '#7D74A8', post, 5, 4, tall - 5)
      box(brush, '#A79FCB', post, 5, 1, tall - 5)
    }
    // A beam on two brackets, and iron letters as big as the ones outside.
    const from = gap.x + gap.wide / 2 - 68
    outlined(brush, '#3A2F58', from, -6, 136, 20)
    box(brush, '#5B4C80', from + 1, -5, 134, 1)
    box(brush, '#2A1F3D', from + 1, 12, 134, 1)
    for (const bolt of [from + 3, from + 131])
      box(brush, '#98A1B3', bolt, 3, 2, 2)
    name(brush, '#8A661A', 0)
    name(brush, '#FFE08A', -1)
  })
}

const NAME = 'Marlow Fixings'

/** The name twice the size of a sign, over the doorway. The brush is at the top of the wall. */
function name(brush: Brush, colour: string, y: number) {
  const wide = wordsWide(NAME)
  const letters = picture(wide, 5, ink => write(ink, NAME, 0, 0, colour))
  brush.drawImage(letters, INNER.gap.x + INNER.gap.wide / 2 - wide, y, wide * 2, 10)
}

/** Only the letters, with the lights on behind them. The same size and place as the board. */
export function paintNameLit() {
  return picture(144, INNER.tall + 8, (brush) => {
    brush.translate(-(INNER.gap.x - 56), 8)
    name(brush, '#F2B53A', 0)
    name(brush, '#FFF3C4', -1)
  })
}

/** An iron column at the end of a rail, up into the dark. `wide` is one tile's worth or two. 14 by 66, or 30. */
export function paintColumn(isLit: boolean) {
  const iron = tones('iron')
  return picture(16, 70, (brush) => {
    shade(brush, 1, 65, 14, 5, 0.3)
    outlined(brush, iron.shade, 1, 60, 14, 8)
    box(brush, iron.light, 2, 61, 12, 1)
    outlined(brush, iron.main, 4, 8, 8, 53)
    box(brush, iron.light, 5, 9, 2, 51)
    box(brush, iron.shade, 9, 9, 2, 51)
    for (const collar of [16, 44])
      outlined(brush, iron.main, 3, collar, 10, 4)
    // It spreads out at the top to hold up the roof.
    outlined(brush, iron.main, 2, 4, 12, 6)
    outlined(brush, iron.main, 0, 0, 16, 6)
    box(brush, iron.light, 1, 1, 14, 1)
    // A lamp in a cage.
    outlined(brush, isLit ? '#FFE9A8' : '#8B83B0', 5, 24, 6, 9)
    box(brush, isLit ? '#FFFBE8' : '#A79FCB', 6, 25, 2, 5)
    box(brush, PLUM, 5, 28, 6, 1)
    outlined(brush, iron.light, 4, 22, 8, 3)
  })
}

/** Only the lamp, for the lit layer: the same place as the column. */
export function paintColumnLit() {
  return picture(16, 70, (brush) => {
    box(brush, '#FFE9A8', 6, 25, 4, 7)
    box(brush, '#FFFBE8', 6, 25, 2, 5)
    box(brush, '#C98622', 6, 28, 4, 1)
  })
}

/** A chain from column to column, with the price of the bay behind it on a board. `wide` by 34. */
export function paintChain(wide: number, name: string, costs: number) {
  return picture(wide, 40, (brush) => {
    for (let link = 0; link < wide; link += 5) {
      const y = 1 + hangs(link / wide, 14)
      shade(brush, link, 36, 4, 2, 0.2)
      if (link / 5 % 2 === 0) {
        box(brush, PLUM, link, y, 6, 4)
        box(brush, '#E9B13F', link + 1, y + 1, 4, 2)
        box(brush, PLUM, link + 2, y + 1, 2, 1)
      }
      else {
        box(brush, PLUM, link, y, 5, 3)
        box(brush, '#FFE08A', link, y + 1, 5, 1)
      }
    }
    const x = Math.round(wide / 2) - 21
    for (const hook of [x + 6, x + 35])
      box(brush, PLUM, hook, 13, 1, 6)
    outlined(brush, CREAM, x, 16, 42, 22)
    box(brush, CORAL, x + 1, 17, 40, 8)
    writeMiddle(brush, name, x, 18, 42, CREAM)
    writeMiddle(brush, `£${costs}`, x, 29, 42, PLUM)
  })
}
