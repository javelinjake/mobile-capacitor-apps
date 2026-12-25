import type { Brush } from '../paint'
import { tones } from '../kit/colours'
import { line, oval, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../paint'

/** What Bex has nearly finished, and the car nobody has started. */

const HONEY = tones('honey')

/** Half the width of a canoe at each step from its nose to its tail. */
const halfOf = (along: number) => Math.round(9 * Math.sin(Math.PI * Math.min(1, Math.max(0, along))) ** 0.6)

/** Stood on its end against the wall: planked as far as the middle, and ribs after that. 20 by 66. */
export function canoe(brush: Brush, x: number, y: number) {
  const tall = 66
  shade(brush, x + 2, y + tall - 3, 20, 5)
  for (let row = 0; row < tall; row++) {
    const half = halfOf((row + 1) / (tall + 1))
    const isPlanked = row > 27 + (row % 3)
    box(brush, PLUM, x + 9 - half, y + row, half * 2 + 2, 1)
    if (half < 2)
      continue
    if (isPlanked) {
      box(brush, '#2F8A57', x + 10 - half, y + row, half * 2, 1)
      box(brush, '#48B06E', x + 10 - half, y + row, Math.max(1, half - 1), 1)
      if (row % 8 === 0)
        box(brush, '#1F6B45', x + 10 - half, y + row, half * 2, 1)
    }
    else {
      // The brick shows through: only the edge, the keel, and a rib now and then.
      brush.clearRect(x + 12 - half, y + row, half * 2 - 4, 1)
      box(brush, '#8A4B34', x + 12 - half, y + row, half * 2 - 4, 1)
      box(brush, HONEY.main, x + 10 - half, y + row, 1, 1)
      box(brush, HONEY.main, x + 9 + half, y + row, 1, 1)
      box(brush, HONEY.light, x + 9, y + row, 2, 1)
      if (row % 6 === 3)
        box(brush, HONEY.main, x + 11 - half, y + row, half * 2 - 2, 2)
    }
  }
  box(brush, '#7FD48E', x + 4, y + 36, 1, 16)
}

/** Two sticks, and one side of it. Its tail is done. 24 by 37. */
export function kite(brush: Brush, x: number, y: number) {
  const [middle, high, wide] = [11, 10, 11]
  for (let row = 0; row < 26; row++) {
    const half = Math.round(row <= high ? wide * row / high : wide * (26 - row) / (26 - high))
    // Coral on the left, and nothing yet on the right.
    box(brush, PLUM, x + middle - half - 1, y + row, half + 2, 1)
    if (half > 0)
      box(brush, row < high ? CORAL : YELLOW, x + middle - half, y + row, half, 1)
    box(brush, PLUM, x + middle + half, y + row, 1, 1)
  }
  line(brush, HONEY.light, x + middle, y, x + middle, y + 25, 1)
  line(brush, HONEY.light, x, y + high, x + middle * 2, y + high, 1)
  for (const [index, [across, down]] of [[13, 28], [9, 33]].entries()) {
    box(brush, CREAM, x + across! + 1, y + down! - 2, 1, 4)
    outlined(brush, ['#48BDAA', '#F093B4'][index]!, x + across! - 2, y + down!, 7, 4)
  }
}

/** The fourth leg is a paint tin. 18 by 26. */
export function chairOnThreeLegs(brush: Brush, x: number, y: number) {
  shade(brush, x, y + 22, 18, 4)
  outlined(brush, HONEY.shade, x + 1, y, 3, 14)
  outlined(brush, HONEY.shade, x + 13, y, 3, 14)
  outlined(brush, HONEY.main, x + 1, y + 1, 15, 4)
  outlined(brush, HONEY.main, x + 1, y + 6, 15, 3)
  outlined(brush, HONEY.main, x, y + 11, 17, 5)
  box(brush, HONEY.light, x + 1, y + 12, 15, 1)
  outlined(brush, HONEY.shade, x + 1, y + 15, 3, 9)
  outlined(brush, HONEY.shade, x + 5, y + 15, 3, 6)
  outlined(brush, '#C9CED8', x + 10, y + 16, 8, 8)
  box(brush, '#4F8FCB', x + 11, y + 19, 6, 3)
}

/** In the corner, and older than the shelves. */
export function cobweb(brush: Brush, x: number, y: number) {
  const thread = 'rgba(255, 255, 255, 0.62)'
  for (const [toX, toY] of [[15, 2], [13, 9], [8, 14], [2, 16]] as const)
    line(brush, thread, x, y, x + toX, y + toY)
  for (const far of [6, 11, 15]) {
    line(brush, thread, x + far, y + 1, x + Math.round(far * 0.8), y + Math.round(far * 0.55))
    line(brush, thread, x + Math.round(far * 0.8), y + Math.round(far * 0.55), x + Math.round(far * 0.52), y + Math.round(far * 0.85))
    line(brush, thread, x + Math.round(far * 0.52), y + Math.round(far * 0.85), x + 1, y + far)
  }
}

/** On the end of its thread, which is `long`. 7 wide. */
export function paintSpider(long: number) {
  return picture(7, long + 6, (brush) => {
    box(brush, 'rgba(255, 255, 255, 0.7)', 3, 0, 1, long)
    for (const [x, y] of [[0, 0], [0, 3], [6, 0], [6, 3], [1, 1], [1, 4], [5, 1], [5, 4]] as const)
      box(brush, PLUM, x, long + y, 1, 1)
    box(brush, PLUM, 2, long, 3, 5)
    box(brush, CORAL, 3, long + 2, 1, 1)
  })
}

const COVER = { light: '#B4C2F2', main: '#8FA3E8', shade: '#6C7FC4', dark: '#4C5C9C' }

/** Seen from the front, under its cover: a roof, a windscreen, a bonnet, and one wheel out of two. 64 by 62. */
export function paintCar() {
  return picture(64, 62, (brush) => {
    shade(brush, 0, 54, 64, 8, 0.3)
    // The wheel it has got, and the bricks it has not.
    outlined(brush, '#3A3458', 6, 46, 12, 13)
    box(brush, '#C9CED8', 9, 51, 6, 4)
    for (const [y, inset] of [[49, 1], [54, 0]] as const) {
      outlined(brush, '#C46A50', 44 + inset, y, 14, 6)
      box(brush, '#DB8468', 45 + inset, y + 1, 12, 1)
    }
    // The roof, then down the windscreen, and out over the bonnet.
    for (let row = 0; row < 26; row++) {
      const half = 21 + Math.round(Math.min(1, row / 22) * 6) - (row < 3 ? (3 - row) * 2 : 0)
      box(brush, PLUM, 31 - half, row, half * 2 + 2, 1)
      box(brush, row < 12 ? COVER.light : COVER.main, 32 - half, row, half * 2, row === 0 ? 0 : 1)
    }
    outlined(brush, COVER.main, 0, 24, 64, 28)
    box(brush, COVER.light, 2, 25, 60, 3)
    box(brush, COVER.shade, 1, 40, 62, 11)
    box(brush, COVER.dark, 1, 49, 62, 2)
    box(brush, COVER.dark, 12, 13, 40, 1)
    box(brush, COVER.main, 9, 14, 46, 10)
    // Two bumps where it looks out.
    for (const x of [6, 45]) {
      roundThing(brush, COVER.main, x, 31, 13, 13)
      oval(brush, COVER.light, x + 2, 33, 7, 6)
    }
    folds(brush)
    // Tied on, with a bow. It is not going anywhere.
    box(brush, PLUM, 1, 45, 62, 1)
    box(brush, YELLOW, 1, 44, 62, 1)
    for (const [x, y, wide, tall] of [[27, 45, 4, 6], [34, 45, 4, 5], [23, 40, 9, 6], [33, 40, 9, 6]] as const)
      outlined(brush, YELLOW, x, y, wide, tall)
    outlined(brush, CORAL, 30, 41, 5, 5)
  })
}

function folds(brush: Brush) {
  for (const [x, y, tall] of [[13, 15, 9], [22, 17, 6], [41, 16, 8], [50, 15, 9], [22, 29, 10], [41, 30, 9], [28, 48, 3], [15, 47, 4], [52, 47, 4]] as const)
    box(brush, COVER.shade, x, y, 1, tall)
  for (let hem = 1; hem < 62; hem += 4)
    box(brush, scatter(hem, 1, 12) > 0.5 ? PLUM : COVER.dark, hem, 51, 3, 1)
}

/** The other wheel, flat on the floor and full of flowers. 32 by 28. */
export function paintTyreBed() {
  return picture(32, 28, (brush) => {
    shade(brush, 1, 23, 31, 5)
    roundThing(brush, '#3A3458', 0, 10, 32, 17)
    oval(brush, '#5A5280', 2, 11, 28, 12)
    oval(brush, PLUM, 5, 12, 22, 9)
    oval(brush, '#6B4A3A', 6, 13, 20, 8)
    const flowers = [[7, 5, CORAL], [12, 1, YELLOW], [17, 4, '#F093B4'], [22, 2, CREAM], [10, 8, CREAM], [20, 8, CORAL], [15, 8, YELLOW]] as const
    for (const [x, y] of flowers) {
      box(brush, '#2F8A57', x + 1, y + 3, 1, 14 - y)
      box(brush, '#48B06E', x + (x % 2 ? 2 : -1), y + 6, 2, 1)
    }
    for (const [x, y, colour] of flowers) {
      outlined(brush, colour, x - 1, y - 1, 5, 5)
      box(brush, colour === YELLOW ? CORAL : YELLOW, x + 1, y + 1, 1, 1)
    }
  })
}
