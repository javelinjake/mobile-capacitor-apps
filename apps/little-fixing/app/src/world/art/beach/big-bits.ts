import type { Tones } from '../kit/colours'
import type { Brush } from '../paint'
import { TONES } from '../kit/colours'
import { line, oval } from '../kit/shapes'
import { box, picture, PLUM, scatter } from '../paint'

/**
 * Each bit from the beach as it is on Dov’s belt, big enough to see what it is: as it lies, and turned over. As it lies,
 * a milk top and a shell are both something round and white. Turned over, nobody could mix them up.
 */

/** Across and down, with the plum line round it. */
export const BIG = 32
const INSIDE = BIG - 2

type Paint = (brush: Brush) => void

/** With a plum line round all of it, whatever shape it is. */
function lined(paint: Paint) {
  const inside = picture(INSIDE, INSIDE, paint)
  const shape = picture(INSIDE, INSIDE, (brush) => {
    brush.drawImage(inside, 0, 0)
    brush.globalCompositeOperation = 'source-in'
    box(brush, PLUM, 0, 0, INSIDE, INSIDE)
  })
  return picture(BIG, BIG, (brush) => {
    for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]] as const)
      brush.drawImage(shape, x, y)
    brush.drawImage(inside, 1, 1)
  })
}

const WHITE: Tones = { light: '#FFFFFF', main: '#FFF3DC', shade: '#D8C9AC', dark: '#B9A98F' }
const RED = TONES.coral
const BLUE: Tones = { light: '#A9B9F8', main: '#7F97F2', shade: '#4B6BE0', dark: '#26389A' }
const ORANGE: Tones = { light: '#FFC48F', main: '#FFA765', shade: '#E8641C', dark: '#A8430F' }

/** Standing on the belt, a little from above: the flat of it, and ribs all round for a thumb. */
function top({ light, main, shade, dark }: Tones): Paint {
  return (brush) => {
    for (let down = 9; down >= 0; down--)
      oval(brush, down > 7 ? dark : shade, 2, 4 + down, 26, 17)
    for (let x = 3; x < 27; x += 3) {
      const drop = Math.round(8 * Math.sqrt(Math.max(0, 1 - ((x - 14) / 13.5) ** 2)))
      box(brush, dark, x, 13 + drop, 1, 7)
    }
    oval(brush, main, 2, 4, 26, 17)
    oval(brush, light, 4, 5, 22, 13)
    oval(brush, main, 6, 7, 19, 11)
    box(brush, '#FFFFFF', 8, 8, 5, 1)
    box(brush, '#FFFFFF', 7, 9, 2, 1)
  }
}

const DIGITS = {
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
} as const

/** The three arrows going round, with the number in the middle that says what it is made of. */
export function mark(brush: Brush, number: 2 | 5, colour: string, behind: string) {
  line(brush, colour, 14, 4, 5, 20, 2)
  line(brush, colour, 15, 4, 24, 20, 2)
  line(brush, colour, 6, 22, 24, 22, 2)
  // Where one arrow stops and the next one starts.
  for (const [x, y] of [[8, 13], [20, 11], [13, 21]] as const)
    box(brush, behind, x, y, 3, 3)
  DIGITS[number].forEach((row, down) => [...row].forEach((letter, over) => {
    if (letter === '#')
      box(brush, colour, 13 + over, 12 + down, 1, 1)
  }))
}

/** On its back. It is hollow, and the mark is at the bottom of it. */
function topTurned({ light, main, shade, dark }: Tones, number: 2 | 5, more?: Paint): Paint {
  return (brush) => {
    oval(brush, main, 1, 1, 28, 28)
    oval(brush, light, 2, 2, 25, 25)
    oval(brush, dark, 3, 3, 24, 24)
    oval(brush, shade, 4, 5, 22, 22)
    mark(brush, number, light === '#FFFFFF' ? '#5A5280' : '#FFFFFF', shade)
    more?.(brush)
  }
}

function sauceTop(brush: Brush) {
  // The lid, up on its hinge, and the little hole the sauce came out of.
  oval(brush, RED.shade, 13, 0, 15, 14)
  oval(brush, RED.main, 14, 1, 12, 11)
  oval(brush, RED.light, 16, 3, 5, 4)
  box(brush, RED.dark, 17, 12, 8, 3)
  for (let down = 7; down >= 0; down--)
    oval(brush, down > 5 ? RED.dark : RED.shade, 2, 9 + down, 23, 13)
  oval(brush, RED.main, 2, 9, 23, 13)
  oval(brush, RED.light, 4, 10, 18, 9)
  oval(brush, RED.main, 5, 11, 17, 9)
  oval(brush, RED.dark, 11, 13, 5, 4)
}

interface Spot { x: number, y: number }

/** Something long, laid along a path: a dot at a time, in turns of its own colours. */
function strand(brush: Brush, path: (along: number) => Spot, { thick, colours, every, steps = 220 }: { thick: number, colours: readonly string[], every: number, steps?: number }) {
  for (let step = 0; step < steps; step++) {
    const { x, y } = path(step / steps)
    const colour = colours[Math.floor(step / every) % colours.length]!
    box(brush, colour, Math.round(x - thick / 2), Math.round(y - thick / 2), thick, thick)
  }
}

const turn = Math.PI * 2
/** Down the page in bends. */
const bends = (along: number): Spot => ({ x: 14.5 + 10 * Math.sin(along * turn * 1.25 + 0.4), y: 3 + along * 24 })
/** Round and round, and a bit further out each time. */
function coils(along: number): Spot {
  const out = 3 + along * 10
  return { x: 15 + out * Math.cos(along * turn * 1.7), y: 15 + out * Math.sin(along * turn * 1.7) }
}
/** Corner to corner, close up. */
const across = (along: number): Spot => ({ x: 3 + along * 19, y: 25 - along * 17 + 3 * Math.sin(along * turn) })

const rope: Paint = brush => strand(brush, bends, { thick: 5, colours: ['#4B6BE0', '#7F97F2', '#A9B9F8'], every: 4 })
function ropeTurned(brush: Brush) {
  strand(brush, across, { thick: 9, colours: ['#4B6BE0', '#7F97F2', '#A9B9F8', '#7F97F2'], every: 9 })
  // The end, melted.
  oval(brush, '#26389A', 18, 1, 12, 12)
  oval(brush, '#4B6BE0', 18, 1, 10, 10)
  oval(brush, '#A9B9F8', 20, 3, 4, 3)
}

function net(brush: Brush, apart: number, thick: number, hasKnots: boolean) {
  for (let from = -30; from < 60; from += apart) {
    line(brush, ORANGE.shade, from, 0, from + 30, 30, thick)
    line(brush, ORANGE.main, from + 30, 0, from, 30, thick)
  }
  if (hasKnots) {
    for (let y = 0; y < 32; y += apart / 2) {
      for (let x = (y / apart * 2) % 2 === 0 ? 0 : apart / 2; x < 32; x += apart) {
        oval(brush, ORANGE.dark, x - 2, y - 2, 7, 7)
        oval(brush, ORANGE.light, x - 1, y - 1, 4, 4)
      }
    }
  }
}

/** Only as much of it as is inside a rag of a shape, so that it is a bit of net and not a square of it. */
function torn(paint: Paint): Paint {
  return (brush) => {
    brush.beginPath()
    for (let y = 0; y < INSIDE; y++) {
      const half = 11 + 2.5 * Math.sin(y / 5 + 0.8) + 1.8 * Math.sin(y / 1.7)
      brush.rect(Math.round(15 - half), y, Math.round(half * 2), 1)
    }
    brush.clip()
    paint(brush)
  }
}

const twine: Paint = brush => strand(brush, coils, { thick: 3, colours: ['#48B06E', '#7FD48E', '#48B06E', '#2F8A57'], every: 8, steps: 300 })
function twineTurned(brush: Brush) {
  // A flat ribbon, on its edge and off it again.
  for (let step = 0; step < 100; step++) {
    const along = step / 100
    const flat = Math.sin(along * turn * 1.25 + 0.6)
    const tall = Math.max(2, Math.round(Math.abs(flat) * 13))
    const x = Math.round(2 + along * 25)
    const y = Math.round(20 - along * 9 - tall / 2)
    box(brush, flat > 0 ? '#48B06E' : '#2F8A57', x, y, 1, tall)
    box(brush, flat > 0 ? '#7FD48E' : '#48B06E', x, y, 1, 1)
    for (let grain = 3; grain < tall - 1; grain += 3)
      box(brush, flat > 0 ? '#7FD48E' : '#48B06E', x, y + grain, 1, 1)
  }
  box(brush, '#FFFFFF', 6, 13, 1, 6)
}

const weed: Paint = brush => strand(brush, coils, { thick: 3, colours: ['#2F8A57', '#48B06E', '#2F8A57', '#1F6B45'], every: 11, steps: 300 })
function weedTurned(brush: Brush) {
  strand(brush, along => bends(0.06 + along * 0.88), { thick: 6, colours: ['#1F6B45', '#2F8A57'], every: 30 })
  for (const along of [0.1, 0.3, 0.5, 0.7, 0.9]) {
    const { x, y } = bends(along)
    const way = x > 14 ? -1 : 1
    oval(brush, '#2F8A57', x + way * 6 - 4, y - 4, 9, 9)
    oval(brush, '#7FD48E', x + way * 6 - 2, y - 3, 4, 4)
    box(brush, '#FFFFFF', x + way * 6 - 1, y - 2, 1, 1)
  }
}

const cotton: Paint = brush => strand(brush, bends, { thick: 3, colours: ['#F6E7C8', '#D8C9AC', '#FFF3DC'], every: 5 })
function cottonTurned(brush: Brush) {
  strand(brush, along => across(along * 0.72), { thick: 6, colours: ['#F6E7C8', '#D8C9AC', '#FFF3DC'], every: 8 })
  // And the end of it, which has gone everywhere.
  for (let hair = 0; hair < 13; hair++) {
    const angle = -1.7 + hair * 0.19
    const long = 8 + scatter(hair, 1, 231) * 7
    line(brush, hair % 2 === 0 ? '#FFF3DC' : '#D8C9AC', 17, 13, Math.round(17 + Math.cos(angle) * long), Math.round(13 + Math.sin(angle) * long))
  }
}

function fishingLine(brush: Brush) {
  for (const [x, y, wide, tall] of [[3, 3, 17, 14], [9, 9, 18, 15], [5, 13, 14, 14]] as const)
    ring(brush, '#9FD3E6', x, y, wide, tall, 1.6)
  line(brush, '#D3EEF6', 20, 20, 28, 27)
}
function fishingLineTurned(brush: Brush) {
  for (const [x, y, wide, tall, colour] of [[1, 6, 18, 14, '#9FD3E6'], [11, 5, 17, 13, '#D3EEF6'], [6, 11, 17, 14, '#6FA9C9'], [9, 2, 11, 24, '#D3EEF6'], [2, 12, 26, 8, '#9FD3E6']] as const)
    ring(brush, colour, x, y, wide, tall, 2)
  oval(brush, '#6FA9C9', 10, 10, 10, 9)
  for (const [x, y] of [[11, 12], [14, 10], [16, 14], [13, 16]] as const)
    box(brush, '#FFFFFF', x, y, 3, 1)
}

/** An oval with a hole right through it, so the belt shows. */
function ring(brush: Brush, colour: string, x: number, y: number, wide: number, tall: number, thick: number) {
  const steps = 160
  for (let step = 0; step < steps; step++) {
    const angle = step / steps * turn
    box(brush, colour, Math.round(x + wide / 2 + Math.cos(angle) * (wide - thick) / 2 - thick / 2), Math.round(y + tall / 2 + Math.sin(angle) * (tall - thick) / 2 - thick / 2), Math.round(thick), Math.round(thick))
  }
}

function shell(brush: Brush) {
  // A limpet. From here it could be the top off anything.
  for (let down = 5; down >= 0; down--)
    oval(brush, down > 3 ? WHITE.dark : WHITE.shade, 2, 7 + down, 26, 17)
  oval(brush, WHITE.main, 2, 7, 26, 17)
  for (let rib = 0; rib < 12; rib++) {
    const angle = rib / 12 * turn + 0.2
    line(brush, WHITE.shade, 15 + Math.cos(angle) * 4, 13 + Math.sin(angle) * 3, 15 + Math.cos(angle) * 12, 15 + Math.sin(angle) * 7)
  }
  oval(brush, WHITE.light, 11, 9, 8, 6)
}
function shellTurned(brush: Brush) {
  oval(brush, WHITE.main, 1, 2, 28, 26)
  for (let rib = 0; rib < 16; rib++) {
    const angle = rib / 16 * turn
    box(brush, WHITE.shade, Math.round(15 + Math.cos(angle) * 12), Math.round(15 + Math.sin(angle) * 11), 2, 2)
  }
  oval(brush, '#F6A8C6', 5, 6, 20, 18)
  oval(brush, '#C4628C', 7, 8, 16, 14)
  oval(brush, '#8A4068', 10, 11, 11, 9)
  box(brush, '#FFFFFF', 8, 9, 4, 1)
}

const STEEL = TONES.steel
/** Crinkled: twenty-one teeth, on the real ones. There is room for sixteen. */
function crinkles(brush: Brush, colour: string, size: number) {
  for (let tooth = 0; tooth < 16; tooth++) {
    const angle = tooth / 16 * turn
    oval(brush, colour, 15 + Math.cos(angle) * size - 3, 15 + Math.sin(angle) * size - 3, 6, 6)
  }
}
function tinTop(brush: Brush) {
  crinkles(brush, STEEL.shade, 11.5)
  oval(brush, STEEL.main, 4, 4, 22, 22)
  oval(brush, '#4F8FCB', 6, 6, 18, 18)
  oval(brush, '#7DB2E0', 8, 7, 12, 8)
  oval(brush, '#4F8FCB', 8, 9, 14, 9)
  box(brush, '#FFFFFF', 11, 13, 8, 4)
}
function tinTopTurned(brush: Brush) {
  crinkles(brush, STEEL.main, 11.5)
  oval(brush, STEEL.dark, 3, 3, 24, 24)
  oval(brush, STEEL.main, 5, 6, 20, 20)
  oval(brush, STEEL.light, 8, 8, 9, 6)
  for (const [x, y, size] of [[4, 14, 7], [16, 20, 8], [20, 8, 6], [11, 17, 4]] as const) {
    oval(brush, '#C46A50', x, y, size, size - 1)
    oval(brush, '#8A5A3C', x + 2, y + 1, size - 3, size - 3)
  }
}

function seaGlass(brush: Brush) {
  oval(brush, '#2F8A57', 2, 6, 25, 20)
  oval(brush, '#48B06E', 2, 5, 25, 18)
  oval(brush, '#7FD48E', 5, 7, 15, 8)
  oval(brush, '#48B06E', 6, 9, 16, 9)
}
function seaGlassTurned(brush: Brush) {
  oval(brush, '#48B06E', 1, 4, 28, 23)
  oval(brush, '#7FD48E', 2, 5, 26, 20)
  oval(brush, '#B8F0C0', 5, 7, 20, 14)
  oval(brush, '#7FD48E', 9, 10, 15, 11)
  line(brush, '#FFFFFF', 7, 14, 13, 8, 2)
  line(brush, '#FFFFFF', 11, 14, 14, 11)
  // What it clinks like.
  for (const [x, y] of [[25, 1], [28, 4], [22, 1]] as const)
    box(brush, '#FFFFFF', x, y, 2, 2)
}

function rubberRing(brush: Brush) {
  ring(brush, ORANGE.dark, 2, 5, 26, 21, 6)
  ring(brush, ORANGE.shade, 2, 4, 26, 21, 6)
  ring(brush, ORANGE.main, 3, 4, 24, 19, 3)
  box(brush, '#FFFFFF', 7, 7, 4, 1)
}
function rubberRingTurned(brush: Brush) {
  ring(brush, ORANGE.shade, 0, 10, 30, 11, 4)
  ring(brush, ORANGE.main, 0, 10, 30, 10, 2)
  // Pulled out both ways, and wanting to go back.
  for (const [x, way] of [[8, 1], [21, -1]] as const) {
    line(brush, '#FFFFFF', x, 15, x + way * 4, 15)
    line(brush, '#FFFFFF', x, 15, x + way * 2, 13)
    line(brush, '#FFFFFF', x, 15, x + way * 2, 17)
  }
}

const SIDES: Record<string, readonly [Paint, Paint]> = {
  'blue-top': [top(BLUE), topTurned(BLUE, 2)],
  'milk-top': [top(WHITE), topTurned(WHITE, 2, brush => box(brush, '#4B6BE0', 11, 25, 8, 1))],
  'sauce-top': [sauceTop, topTurned(RED, 5)],
  'fizz-top': [top(ORANGE), topTurned(ORANGE, 2)],
  'blue-rope': [rope, ropeTurned],
  'orange-net': [torn(brush => net(brush, 7, 1, false)), torn(brush => net(brush, 14, 3, true))],
  'green-twine': [twine, twineTurned],
  'fishing-line': [fishingLine, fishingLineTurned],
  'shell': [shell, shellTurned],
  'tin-top': [tinTop, tinTopTurned],
  'sea-glass': [seaGlass, seaGlassTurned],
  'string': [cotton, cottonTurned],
  'weed': [weed, weedTurned],
  'rubber-ring': [rubberRing, rubberRingTurned],
}

const kept = new Map<string, HTMLCanvasElement>()

export function bigBit(id: string, isTurned: boolean): HTMLCanvasElement {
  const key = `${id} ${isTurned}`
  let painted = kept.get(key)
  if (!painted)
    kept.set(key, painted = lined(SIDES[id]![isTurned ? 1 : 0]))
  return painted
}
