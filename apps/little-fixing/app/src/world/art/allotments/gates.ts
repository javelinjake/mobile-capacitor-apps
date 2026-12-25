import type { Brush } from '../paint'
import { line, oval, stones } from '../kit/shapes'
import { enamelSign } from '../kit/signs'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade } from '../paint'

/** The station gates at the top of the allotments: two brick pillars, an iron arch, and the clock over it all. */

const IRON = { face: '#2B8C7E', light: '#48BDAA', dark: '#1E6B62' }

/** The whole arch without its clock or its gates, 80 by 82. The way through is 32 wide, from 24 in. */
export function paintArch() {
  return picture(80, 82, (brush) => {
    shade(brush, 4, 78, 24, 4, 0.3)
    shade(brush, 52, 78, 24, 4, 0.3)
    // The iron runs from one pillar to the other, and up to hold the clock.
    for (let across = 0; across < 40; across++) {
      const rise = Math.round(9 * Math.sin((across / 39) * Math.PI))
      box(brush, PLUM, 20 + across, 34 - rise, 1, 5)
      box(brush, IRON.face, 20 + across, 35 - rise, 1, 3)
      box(brush, IRON.light, 20 + across, 35 - rise, 1, 1)
    }
    enamelSign(brush, 14, 36, 'Station', 52)
    for (const x of [8, 56])
      pillar(brush, x)
  })
}

function pillar(brush: Brush, x: number) {
  box(brush, PLUM, x, 38, 16, 43)
  stones(brush, x + 1, 38, 14, 42, { width: 8, height: 4 }, { gap: '#C48F62', faces: ['#D9AA7C', '#D9AA7C', '#E9C39A', '#D09F70'] }, 251)
  box(brush, 'rgba(32, 18, 58, 0.16)', x + 11, 38, 4, 42)
  outlined(brush, '#D9CFC0', x - 2, 34, 20, 6)
  box(brush, '#EFE7DB', x - 1, 35, 18, 1)
  outlined(brush, '#A89C8C', x - 1, 76, 18, 5)
  lantern(brush, x + 3, 21)
}

/** A square lamp on top of a pillar, 10 by 14. */
function lantern(brush: Brush, x: number, y: number) {
  outlined(brush, IRON.dark, x + 3, y, 4, 3)
  outlined(brush, IRON.dark, x, y + 2, 10, 4)
  outlined(brush, '#DCE8EE', x + 1, y + 5, 8, 9)
  box(brush, '#FFFFFF', x + 2, y + 6, 2, 4)
}

/** The lanterns alight, for `paintLit`: the arch's own top left. */
export function archLit(brush: Brush, x: number, y: number) {
  for (const across of [11, 59]) {
    box(brush, '#FFE9A8', x + across + 1, y + 27, 8, 7)
    box(brush, '#FFFFFF', x + across + 2, y + 27, 3, 4)
  }
}

/** How big the clock is, and the pin its hands turn on. */
export const CLOCK = { size: 27, pin: 13 }

/** The face, with no hands. Nobody has cleaned it since it stopped, until you come. */
export function paintClockFace(look: 'broken' | 'mended') {
  const isClean = look === 'mended'
  return picture(CLOCK.size, CLOCK.size, (brush) => {
    oval(brush, PLUM, 0, 0, 27, 27)
    oval(brush, IRON.face, 1, 1, 25, 25)
    box(brush, IRON.light, 9, 1, 8, 1)
    oval(brush, PLUM, 3, 3, 21, 21)
    oval(brush, isClean ? CREAM : '#CFC4B0', 4, 4, 19, 19)
    ticks(brush, isClean ? PLUM : '#8E8598')
    if (isClean)
      return
    // Moss, and a crack.
    box(brush, '#8AAE6B', 6, 18, 5, 2)
    box(brush, '#8AAE6B', 8, 20, 6, 1)
    line(brush, '#8E8598', 16, 6, 19, 10)
    line(brush, '#8E8598', 19, 10, 18, 13)
  })
}

function ticks(brush: Brush, colour: string) {
  for (const [x, y, width, height] of [[13, 5, 1, 2], [13, 20, 1, 2], [5, 13, 2, 1], [20, 13, 2, 1]] as const)
    box(brush, colour, x, y, width, height)
}

/** The face after dark, for a sprite that shines. */
export function paintClockLit() {
  return picture(CLOCK.size, CLOCK.size, (brush) => {
    oval(brush, '#FFE9A8', 4, 4, 19, 19)
    oval(brush, '#FFF8E0', 6, 6, 13, 13)
    ticks(brush, PLUM)
  })
}

/** One hand on its pin. `turn` is how far round it is, from 0 to 1. */
export function paintHand(hand: 'hour' | 'minute', turn: number) {
  const long = hand === 'hour' ? 5 : 8
  const { pin } = CLOCK
  return picture(CLOCK.size, CLOCK.size, (brush) => {
    const x = Math.round(pin + Math.sin(turn * Math.PI * 2) * long)
    const y = Math.round(pin - Math.cos(turn * Math.PI * 2) * long)
    if (hand === 'hour') {
      line(brush, PLUM, pin, pin, x, y, 2)
      return
    }
    line(brush, '#B23F3A', pin, pin, x, y)
    line(brush, CORAL, pin, pin, x, y)
    box(brush, PLUM, pin - 1, pin - 1, 3, 3)
    box(brush, CORAL, pin, pin, 1, 1)
  })
}

/** Both gates shut, 32 by 31, with a chain round the middle. */
export function paintGatesShut() {
  return picture(32, 31, (brush) => {
    for (const x of [0, 16])
      leaf(brush, x, 16)
    box(brush, PLUM, 11, 15, 10, 3)
    for (const link of [12, 15, 18])
      box(brush, '#C9CED8', link, 16, 2, 1)
    outlined(brush, '#F2B53A', 14, 17, 5, 6)
    box(brush, PLUM, 16, 19, 1, 2)
  })
}

function leaf(brush: Brush, x: number, width: number) {
  for (let bar = x + 1; bar < x + width; bar += 4) {
    box(brush, PLUM, bar - 1, 2, 3, 28)
    box(brush, IRON.face, bar, 1, 1, 28)
    box(brush, IRON.light, bar, 0, 1, 2)
  }
  for (const rail of [4, 14, 26]) {
    box(brush, PLUM, x, rail, width, 4)
    box(brush, IRON.face, x, rail + 1, width, 2)
    box(brush, IRON.light, x, rail + 1, width, 1)
  }
}

/** Both swung right back, seen edge on, 32 by 31 with the way clear between. */
export function paintGatesOpen() {
  return picture(32, 31, (brush) => {
    for (const x of [0, 27]) {
      outlined(brush, IRON.face, x, 1, 5, 30)
      box(brush, IRON.light, x + 1, 2, 1, 28)
      for (const rail of [5, 15, 27])
        box(brush, IRON.dark, x + 1, rail, 3, 2)
    }
  })
}
