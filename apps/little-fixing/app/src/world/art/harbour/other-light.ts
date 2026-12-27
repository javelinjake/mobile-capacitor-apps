import { TONES } from '../kit/colours'
import { line, oval, roundThing } from '../kit/shapes'
import { box, CREAM, outlined, picture, PLUM, shade } from '../paint'

/** What is on the quay for The Other Light: Mags's chart and her pump, a horn as tall as Wren, a ring, and a small blue boat. */

const { blue, brass, chestnut, coral, cream, honey, iron, steel, teal, yellow } = TONES

/** On an easel by the red boat, 26 by 30: held down with a mug and a fish, and then with clips. */
export function paintChart(isMended: boolean) {
  return picture(26, 30, (brush) => {
    shade(brush, 2, 27, 22, 3)
    line(brush, PLUM, 5, 18, 2, 28, 2)
    line(brush, PLUM, 19, 18, 22, 28, 2)
    outlined(brush, honey.main, 0, 1, 26, 20)
    outlined(brush, '#BFE4EE', 2, 3, isMended ? 22 : 21, isMended ? 16 : 17)
    // Us, and a line out to a thumbprint.
    box(brush, '#7EBB86', 4, 13, 6, 4)
    box(brush, '#5FA052', 4, 16, 6, 1)
    for (let dash = 0; dash < 4; dash++)
      box(brush, iron.main, 10 + dash * 2, 12 - dash, 1, 1)
    oval(brush, coral.main, 18, 5, 4, 5)
    if (isMended) {
      for (const [x, y] of [[4, 1], [19, 1], [4, 16], [19, 16]] as const)
        outlined(brush, teal.light, x, y, 4, 4)
      return
    }
    roundThing(brush, yellow.main, 1, 0, 7, 7)
    outlined(brush, steel.main, 13, 16, 9, 4)
    box(brush, steel.shade, 21, 15, 3, 6)
  })
}

/** A pump on a board, 18 by 24. `isUp` is the top of a stroke, and the bottom of one has a splash with it. */
export function paintPump(isMended: boolean, isUp = false) {
  return picture(18, 24, (brush) => {
    shade(brush, 1, 21, 16, 3)
    outlined(brush, chestnut.main, 0, 18, 18, 5)
    outlined(brush, isMended ? blue.main : iron.light, 4, 8, 8, 11)
    box(brush, isMended ? blue.light : steel.shade, 5, 9, 2, 9)
    outlined(brush, steel.main, 11, 12, 6, 4)
    const top = isUp ? 0 : 4
    box(brush, PLUM, 7, top + 2, 2, 8 - top)
    outlined(brush, coral.main, 3, top, 10, 3)
    if (isMended && !isUp) {
      box(brush, '#A9D6E8', 15, 17, 2, 3)
      box(brush, '#FFFFFF', 16, 19, 1, 1)
    }
    else if (!isMended) {
      for (const [x, y] of [[14, 8], [16, 5], [13, 3]] as const)
        roundThing(brush, '#D8F3F8', x, y, 3, 3)
    }
  })
}

/** The fog horn, taller than Wren, 26 by 38: its mouth out to sea. With the reed in, it has been polished. */
export function paintFogHorn(isMended: boolean) {
  const [light, main, dark] = isMended ? [brass.light, brass.main, brass.shade] : ['#A5B8A0', '#7E9482', '#5C7066']
  return picture(26, 38, (brush) => {
    shade(brush, 3, 35, 20, 3)
    outlined(brush, chestnut.shade, 9, 20, 8, 17)
    box(brush, chestnut.main, 10, 21, 2, 15)
    // Wide at the mouth, and a mouthpiece you can reach.
    for (let along = 0; along < 18; along++) {
      const half = Math.round(2 + (along / 17) ** 2 * 8)
      box(brush, PLUM, 22 - along, 11 - half - 1, 1, half * 2 + 2)
      box(brush, main!, 22 - along, 11 - half, 1, half * 2)
      box(brush, light!, 22 - along, 11 - half, 1, 1)
      box(brush, dark!, 22 - along, 11 + half - 2, 1, 2)
    }
    oval(brush, PLUM, 1, 0, 7, 22)
    oval(brush, dark!, 2, 1, 5, 20)
    oval(brush, '#2F2848', 3, 3, 3, 16)
    outlined(brush, isMended ? coral.main : steel.shade, 21, 8, 5, 6)
    // The sign.
    outlined(brush, CREAM, 6, 23, 14, 8)
    box(brush, iron.main, 8, 25, 10, 1)
    box(brush, isMended ? coral.main : cream.shade, 9, 28, 8, 1)
  })
}

/** One low note going out to sea, 12 by 16. */
export function paintNote(frame: number) {
  return picture(12, 16, (brush) => {
    for (let ring = 0; ring <= frame; ring++) {
      const x = 9 - ring * 4
      line(brush, CREAM, x, 5 - ring, x - 1, 8, 1)
      line(brush, CREAM, x - 1, 8, x, 11 + ring, 1)
    }
  })
}

/** The bolt at the end of the jetty, 20 by 20, with a small cone beside it, and then a ring. */
export function paintMooring(isMended: boolean) {
  return picture(20, 20, (brush) => {
    shade(brush, 1, 17, 18, 3)
    outlined(brush, iron.light, 5, 2, 7, 8)
    box(brush, steel.shade, 6, 3, 5, 2)
    if (isMended) {
      roundThing(brush, coral.main, 2, 6, 13, 13)
      oval(brush, PLUM, 5, 9, 7, 7)
      brush.clearRect(6, 10, 5, 5)
      box(brush, coral.light, 5, 7, 5, 1)
      return
    }
    box(brush, '#B0603A', 7, 10, 3, 2)
    for (const [wide, y] of [[1, 9], [3, 11], [5, 13], [7, 15]] as const)
      box(brush, y === 11 || y === 15 ? CREAM : coral.main, 16 - Math.floor(wide / 2), y, wide, 2)
    box(brush, PLUM, 12, 17, 8, 2)
  })
}

/** A small blue boat with one patched sail, rolled, and ALSO on the bow. 52 by 44. */
export function paintAlso() {
  return picture(52, 44, (brush) => {
    outlined(brush, chestnut.main, 20, 0, 3, 32)
    line(brush, PLUM, 21, 27, 45, 22, 2)
    // The sail, put away as if it had been told to.
    for (let along = 0; along < 23; along++)
      box(brush, along === 11 ? coral.light : along % 5 === 4 ? cream.shade : cream.main, 22 + along, 25 - Math.floor(along / 5), 1, 4)
    line(brush, iron.main, 21, 1, 4, 28)
    outlined(brush, '#F2B53A', 26, 28, 8, 5)
    for (let row = 0; row < 12; row++) {
      const stern = Math.floor(row / 4)
      const bow = Math.floor(row * 0.8)
      box(brush, PLUM, stern, 30 + row, 52 - stern - bow, 1)
      if (row > 0)
        box(brush, row < 3 ? cream.main : row === 3 ? blue.light : row > 8 ? blue.shade : blue.main, stern + 1, 30 + row, 50 - stern - bow, 1)
    }
    box(brush, PLUM, 4, 42, 38, 1)
    box(brush, 'rgba(216, 243, 248, 0.9)', 1, 43, 46, 1)
    // ALSO, as well as it can be done in four pixels.
    for (const [x, rows] of [[28, ['.x.', 'x.x', 'xxx', 'x.x']], [32, ['x..', 'x..', 'x..', 'xxx']], [36, ['.xx', 'x..', '..x', 'xx.']], [40, ['xxx', 'x.x', 'x.x', 'xxx']]] as const) {
      rows.forEach((letters, down) => [...letters].forEach((letter, across) => letter === 'x' && box(brush, CREAM, x + across, 35 + down, 1, 1)))
    }
  })
}
