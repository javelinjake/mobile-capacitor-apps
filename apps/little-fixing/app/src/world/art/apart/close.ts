import type { apart } from '@ld/little-fixing-core'
import type { Brush } from '../paint'
import type { Bits } from './things'
import { wordsWide, write } from '../kit/letters'
import { oval } from '../kit/shapes'
import { GLINT, shadowOf, STUFF } from '../mat/carve'
import { box, outlined, picture, PLUM } from '../paint'
import { SCREW_DOWN } from './bits'
import { paintFailed } from './failed'

/** Two more pictures for the mat: the bit that failed, under the big glass, and what you get for knowing why. */

const [BRASS_LIT, BRASS, BRASS_SHADE, BRASS_EDGE] = STUFF.brass
const PAPER = '#F6E7C8'
const PAPER_LINE = '#E3CFA6'

/** The middle of the mat, and how much of it there is to fill. */
interface Room { width: number, height: number }

function ring(brush: Brush, colour: string, x: number, y: number, reach: number) {
  oval(brush, colour, Math.round(x - reach), Math.round(y - reach), Math.round(reach * 2), Math.round(reach * 2))
}

/** The bit that failed, as large as will go, on a sheet of paper under the magnifying glass. */
export function paintCloseUp(thing: apart.Thing, bits: Bits, { width, height }: Room): HTMLCanvasElement {
  const reach = Math.floor(Math.min(width, height) / 2) - 8
  const [x, y] = [Math.floor(width / 2), Math.floor(height / 2)]
  const bit = paintFailed(thing, bits, 2)
  const across = Math.hypot(bit.width, bit.height)
  const size = Math.max(1, Math.floor(reach * 1.9 / across))
  return picture(width, height, (brush) => {
    // The handle goes off the edge of the mat, the way a hand would have it.
    for (let step = 0; step < reach; step++) {
      const along = reach * 0.74 + step
      box(brush, PLUM, x + along - 1, y + along - 1, 13, 13)
      box(brush, step < 6 ? BRASS : '#7A4A33', x + along, y + along, 11, 11)
      box(brush, step < 6 ? BRASS_LIT : '#A2683A', x + along + 2, y + along, 3, 3)
    }
    ring(brush, 'rgba(32, 18, 58, 0.26)', x + 3, y + 5, reach)
    ring(brush, PLUM, x, y, reach)
    ring(brush, BRASS_LIT, x, y, reach - 1)
    ring(brush, BRASS, x + 1, y + 1, reach - 2)
    ring(brush, BRASS_EDGE, x, y, reach - 5)
    ring(brush, PLUM, x, y, reach - 6)
    ring(brush, PAPER, x, y, reach - 7)
    brush.globalCompositeOperation = 'source-over'
    for (let line = -reach + 14; line < reach - 7; line += 12) {
      const half = Math.floor(Math.sqrt(Math.max(0, (reach - 8) ** 2 - line ** 2)))
      box(brush, PAPER_LINE, x - half, y + line, half * 2, 1)
    }
    const [left, top] = [Math.floor(x - bit.width * size / 2), Math.floor(y - bit.height * size / 2)]
    brush.globalAlpha = 0.22
    brush.drawImage(shadowOf(bit), left + size * 2, top + size * 3, bit.width * size, bit.height * size)
    brush.globalAlpha = 1
    brush.drawImage(bit, left, top, bit.width * size, bit.height * size)
    // The glass itself.
    for (let step = 0; step < reach * 0.34; step++) {
      box(brush, GLINT, x - reach * 0.72 + step, y - reach * 0.3 - step, 4, 1)
      box(brush, GLINT, x - reach * 0.6 + step, y - reach * 0.28 - step, 2, 1)
    }
  })
}

/** As many words to a line as will go. */
function linesOf(words: string, width: number): string[] {
  const lines: string[] = []
  for (const word of words.split(' ')) {
    const last = lines.at(-1)
    if (last !== undefined && wordsWide(`${last} ${word}`) <= width)
      lines[lines.length - 1] = `${last} ${word}`
    else
      lines.push(word)
  }
  return lines
}

const BLUE = '#2F5FA8'
const BLUE_LINE = '#4C7BC4'

/** A drawing of something to make, rolled out flat. It has its name on it: there may be no picture of the thing itself yet. */
function paintDrawing(makes: string): HTMLCanvasElement {
  const [width, height] = [72, 60]
  return picture(width, height, (brush) => {
    outlined(brush, BLUE, 0, 0, width, height)
    for (let x = 6; x < width - 2; x += 6)
      box(brush, BLUE_LINE, x, 2, 1, height - 4)
    for (let y = 6; y < height - 2; y += 6)
      box(brush, BLUE_LINE, 2, y, width - 4, 1)
    for (const [x, y, wide, high] of [[4, 4, width - 8, 1], [4, height - 5, width - 8, 1], [4, 4, 1, height - 8], [width - 5, 4, 1, height - 8], [4, height - 14, width - 8, 1]] as const)
      box(brush, GLINT, x, y, wide, high)
    const lines = linesOf(makes.replace(/^an? /, ''), width - 16)
    const top = Math.floor((height - 14 - lines.length * 8) / 2) + 2
    lines.forEach((line, row) => {
      const [x, y, wide] = [Math.floor((width - wordsWide(line)) / 2), top + row * 8, wordsWide(line)]
      box(brush, BLUE, x - 2, y - 1, wide + 4, 8)
      write(brush, line, x, y, GLINT)
    })
    // Whoever drew it has signed it.
    write(brush, 'you', width - 21, height - 11, GLINT)
  })
}

/** The jar off your bench, with that many screws and springs in it. It looks full long before it is. */
function paintJar(count: number): HTMLCanvasElement {
  const [width, height] = [44, 60]
  const screw = SCREW_DOWN.draw(SCREW_DOWN.width, SCREW_DOWN.height)
  return picture(width, height, (brush) => {
    outlined(brush, '#BFE0EA', 2, 9, width - 4, height - 9)
    outlined(brush, BRASS, 5, 0, width - 10, 10)
    box(brush, BRASS_LIT, 6, 1, width - 12, 2)
    for (let x = 8; x < width - 8; x += 4)
      box(brush, BRASS_SHADE, x, 4, 1, 5)
    for (let index = 0; index < Math.min(count, 24); index++) {
      const [row, column] = [Math.floor(index / 3), index % 3]
      brush.drawImage(screw, 3 + column * 12 + (row % 2) * 2, height - 11 - row * 5)
    }
    brush.globalAlpha = 0.35
    box(brush, GLINT, 6, 14, 4, height - 22)
    box(brush, GLINT, 12, 14, 1, height - 26)
    brush.globalAlpha = 1
  })
}

/** What you get for knowing why. */
export function paintKept(thing: apart.Thing, jar: number, { width, height }: Room): HTMLCanvasElement {
  const pictures = [paintDrawing(thing.makes), paintJar(jar)]
  const wide = pictures.reduce((sum, { width: one }) => sum + one, 14)
  const size = Math.max(1, Math.floor(Math.min((width - 12) / wide, (height - 12) / 60)))
  return picture(width, height, (brush) => {
    let x = Math.floor((width - wide * size) / 2)
    for (const one of pictures) {
      const y = Math.floor((height - one.height * size) / 2)
      brush.globalAlpha = 0.28
      brush.drawImage(shadowOf(one), x + size * 2, y + size * 3, one.width * size, one.height * size)
      brush.globalAlpha = 1
      brush.drawImage(one, x, y, one.width * size, one.height * size)
      x += (one.width + 14) * size
    }
  })
}
