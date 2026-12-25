import type { Brush } from '../paint'
import { raisedBed } from '../kit/ground'
import { line, oval, roundThing } from '../kit/shapes'
import { vegetables } from '../kit/vegetables'
import { box, CORAL, outlined, picture, PLUM, shade } from '../paint'

/** Pat's plot, and the machine that plants it. */

/** Her bed, 112 by 62, and the ring of carrots she did not mean. */
export function patsBed(brush: Brush, x: number, y: number) {
  raisedBed(brush, x, y, 112, 62)
  const middle = { x: x + 28, y: y + 28 }
  ring(brush, middle.x, middle.y, 21, 18)
  ring(brush, middle.x, middle.y, 11, 9)
  const carrots = Array.from({ length: 11 }, (_, index) => index / 11 * Math.PI * 2)
    .map(turn => ({ x: Math.round(middle.x + Math.cos(turn) * 19) - 3, y: Math.round(middle.y + Math.sin(turn) * 16) - 5 }))
    .sort((a, b) => a.y - b.y)
  for (const carrot of carrots)
    vegetables(brush, carrot.x, carrot.y, 7, 'carrot', 0)
}

/** The rut a wheel leaves when there is only one of it. */
function ring(brush: Brush, x: number, y: number, across: number, down: number) {
  for (let step = 0; step < 90; step++) {
    const turn = step / 90 * Math.PI * 2
    box(brush, step % 3 === 0 ? '#94633E' : '#5F3B23', Math.round(x + Math.cos(turn) * across), Math.round(y + Math.sin(turn) * down), 1, 1)
  }
}

/** The rest of the bed, 54 by 50: a second ring just coming up, or five rows you could rule a line with. */
export function paintRows(look: 'broken' | 'mended', frame = 0) {
  return picture(54, 50, (brush) => {
    if (look === 'broken') {
      ring(brush, 24, 22, 19, 16)
      ring(brush, 24, 22, 13, 10)
      for (let sprout = 0; sprout < 14; sprout++) {
        const turn = sprout / 14 * Math.PI * 2
        leafPair(brush, Math.round(24 + Math.cos(turn) * 16), Math.round(21 + Math.sin(turn) * 13), 0)
      }
      return
    }
    for (let row = 0; row < 5; row++) {
      const y = 3 + row * 9
      box(brush, '#94633E', 0, y + 4, 54, 1)
      box(brush, '#5F3B23', 0, y + 6, 54, 1)
      for (let across = 1; across < 52; across += 6)
        leafPair(brush, across, y, (frame + row) % 2)
    }
  })
}

/** 5 by 5, and it nods. */
function leafPair(brush: Brush, x: number, y: number, nod: number) {
  box(brush, '#7FD48E', x + nod, y, 2, 2)
  box(brush, '#7FD48E', x + 3 + nod, y, 1, 2)
  box(brush, '#48B06E', x + 2, y + 1, 1, 4)
  box(brush, '#48B06E', x + 1 + nod, y + 2, 3, 1)
}

/** The seed drill, 38 by 34: down on one side, or up on two wheels. */
export function paintDrill(look: 'broken' | 'mended') {
  const isUp = look === 'mended'
  return picture(38, 34, (brush) => {
    shade(brush, 2, 30, 34, 4, 0.3)
    const drop = isUp ? 0 : 5
    // Two long handles to walk behind.
    for (const [fromX, toX] of [[12, 3], [25, 35]] as const) {
      line(brush, PLUM, fromX, 15, toX, 1 + (toX > 20 ? drop : 0), 4)
      line(brush, '#C99A5B', fromX + 1, 15, toX + 1, 2 + (toX > 20 ? drop : 0), 2)
      box(brush, '#7A4A33', toX, 1 + (toX > 20 ? drop : 0), 4, 3)
    }
    // The hopper, wide at the top.
    for (let row = 0; row < 14; row++) {
      const inset = Math.floor(row / 3)
      for (let across = inset; across < 24 - inset; across++) {
        const y = 10 + row + Math.round(across * drop / 23)
        box(brush, row === 0 || row === 13 || across === inset || across === 23 - inset ? PLUM : row < 3 ? '#5F3B23' : across < 7 + inset ? '#63B4BC' : '#4BA0AE', 7 + across, y, 1, 1)
      }
    }
    // Seed in the top, and three spouts for it to come out of.
    for (const [x, y] of [[11, 10], [15, 11], [19, 10], [23, 11], [13, 12], [21, 12]] as const)
      box(brush, '#F2D279', x, y + Math.round((x - 7) * drop / 23), 2, 1)
    for (const spout of [14, 18, 22]) {
      box(brush, PLUM, spout - 1, 22, 4, 10)
      box(brush, '#C9CED8', spout, 23, 2, 8)
    }
    wheel(brush, 1, 15, false)
    if (isUp)
      wheel(brush, 22, 15, true)
    else
      box(brush, PLUM, 29, 26, 7, 2)
  })
}

/** 16 across. The new one is bright. */
function wheel(brush: Brush, x: number, y: number, isNew: boolean) {
  roundThing(brush, isNew ? CORAL : '#5A5280', x, y, 16, 17)
  oval(brush, PLUM, x + 3, y + 3, 10, 11)
  oval(brush, '#7A4F30', x + 4, y + 4, 8, 9)
  box(brush, isNew ? '#FF9A86' : '#8E8598', x + 7, y + 3, 2, 11)
  box(brush, isNew ? '#FF9A86' : '#8E8598', x + 3, y + 7, 10, 2)
  outlined(brush, '#F2D279', x + 6, y + 6, 4, 4)
}
