import type { Brush } from '../../paint'
import type { CloseUp, Spot } from './parts'
import { clocksGame as game } from '@ld/little-fixing-core'
import { writeMiddle } from '../../kit/letters'
import { line, oval, roundThing } from '../../kit/shapes'
import { clock } from '../../kit/wall-things'
import { box, CORAL, CREAM, outlined, PLUM, stamp, TEAL, YELLOW } from '../../paint'
import { digits, paintKey, paintLabel, round, writeBigMiddle } from './parts'

/** The clocks that are indoors on the high street, close to: the cooker, Pat’s, the cuckoo, and Dev’s four. */

const STEEL = { main: '#C9CED8', light: '#EEF2F6', dark: '#98A1B3' }

const BELL = ['....#....', '...###...', '..#####..', '..#####..', '..#####..', '.#######.', '#########', '...###...', '....#....']
const PAN = ['..#..#...', '.#..#....', '.........', '######...', '######...', '#########', '#########', '######...', '.####....']
const FLAKE = ['....#....', '.#.###.#.', '..#.#.#..', '.#.###.#.', '####.####', '.#.###.#.', '..#.#.#..', '.#.###.#.', '....#....']
const PICTURES = { bell: BELL, pan: PAN, flake: FLAKE }
const KNOBS = game.COOKER_BUTTONS.map((id, index) => ({ id, x: (index - 1) * 34 }))

/** What the cooker says, by what has just been done to it. Nobody knows what HELLO is about. */
const COOKER_SAYS: Record<string, string> = { right: 'BEEP', wrong: 'DEFROST', all: 'HELLO' }

export const cooker: CloseUp = {
  paint: (brush, x, y, { toy, minute, at }) => {
    const { parts: [pressed = 0], luck, says, isOn } = toy
    const left = x - 62 + Math.round(at.jump * 3)
    outlined(brush, STEEL.main, left, y - 40, 124, 80)
    box(brush, STEEL.light, left + 2, y - 39, 120, 2)
    box(brush, STEEL.dark, left + 1, y + 34, 122, 4)
    // The glass, and what it has to say for itself.
    outlined(brush, '#1E1A2E', left + 22, y - 33, 80, 26)
    box(brush, '#33294C', left + 24, y - 31, 76, 1)
    const words = COOKER_SAYS[says] ?? digits(isOn ? minute : minute - 60)
    writeBigMiddle(brush, words, left + 62, y - 25, isOn ? '#7FD48E' : '#F2B53A')
    // The dent, on the right, where everybody hits it.
    roundThing(brush, STEEL.dark, left + 106, y - 26, 13, 13)
    oval(brush, '#B4BBC9', left + 109, y - 23, 9, 9)
    for (const { id, x: across } of KNOBS) {
      const isLit = isOn || luck.slice(0, pressed).includes(game.COOKER_BUTTONS.indexOf(id))
      roundThing(brush, isLit ? '#B8E6B0' : CREAM, left + 62 + across - 12, y + 2, 24, 24)
      oval(brush, isLit ? '#D7F3CF' : '#FFFFFF', left + 62 + across - 9, y + 3, 16, 8)
      stamp(brush, PICTURES[id], { '#': isLit ? '#2F8A57' : PLUM }, left + 62 + across - 5, y + 9)
    }
    if (says === 'all')
      burst(brush, left + 112, y - 20)
  },
  spots: ({ moves }) => [
    ...KNOBS.map(({ id, x }): Spot => ({ move: id, x: x - 16, y: -2, width: 32, height: 34 })),
    { move: 'thump', x: -62, y: -40, width: 124, height: 80 },
  ].filter(({ move }) => moves.includes(move)),
}

/** Lines round something that wants hitting. */
function burst(brush: Brush, x: number, y: number) {
  for (let ray = 0; ray < 8; ray++) {
    const [from, to] = [round(x, y, ray / 8, 9), round(x, y, ray / 8, 12)]
    line(brush, CORAL, from.x, from.y, to.x, to.y)
  }
}

/** Half of the hands’ way round, for a finger: the left side is back, and the right side is on. The plate under it says that it is done. */
const PLATE = { width: 88, height: 13, y: 32 }

export const patsClock: CloseUp = {
  paint: (brush, x, y, { minute, at, toy, isYours }) => {
    const size = 71
    const [left, top] = [x - 35, y - 44 + Math.round(at.jump * 2)]
    const shows = game.postOfficeSays(minute, at.one)
    clock(brush, left, top, { hours: Math.floor(shows / 60), minutes: shows % 60, size, rim: 'plum' })
    // The key is in it, and stays in it until Pat has it back.
    if (!toy.isOn)
      paintKey(brush, x + 22, y + 12, isYours)
    outlined(brush, CREAM, x - PLATE.width / 2, y + PLATE.y, PLATE.width, PLATE.height)
    writeMiddle(brush, 'FAST ON PURPOSE. P.', x - PLATE.width / 2, y + PLATE.y + 4, PLATE.width, PLUM)
  },
  spots: ({ moves }) => [
    { move: 'back', x: -60, y: -46, width: 60, height: 76 },
    { move: 'on', x: 0, y: -46, width: 60, height: 76 },
    { move: 'stop', x: -PLATE.width / 2, y: PLATE.y - 2, width: PLATE.width, height: PLATE.height + 4 },
  ].filter(({ move }) => moves.includes(move)),
}

const WOOD = { main: '#A2683A', light: '#C98A4E', dark: '#6F4326' }

export const cuckoo: CloseUp = {
  paint: (brush, x, y, { toy, minute, at }) => {
    // The two fir cones, one down and one up.
    for (const [across, down] of [[-12, 8 - at.one * 5], [10, 2 + at.one * 5]] as const) {
      box(brush, '#C98622', x + across + 1, y + 24, 1, 10 + Math.round(down))
      roundThing(brush, WOOD.dark, x + across - 2, y + 32 + Math.round(down), 7, 9)
    }
    outlined(brush, WOOD.main, x - 32, y - 16, 64, 44)
    box(brush, WOOD.light, x - 31, y - 15, 62, 2)
    box(brush, WOOD.dark, x - 31, y + 24, 62, 3)
    // The roof, a row at a time, with a pine leaf at each end of it.
    for (let row = 0; row < 26; row++) {
      const half = 6 + Math.round(row * 1.35)
      box(brush, PLUM, x - half - 1, y - 42 + row, half * 2 + 2, 1)
      box(brush, row % 5 === 4 ? '#1F6B47' : '#2F8A57', x - half, y - 42 + row, half * 2, 1)
    }
    box(brush, PLUM, x - 7, y - 43, 14, 1)
    const shows = toy.isOn ? minute : minute - 60
    clock(brush, x - 14, y - 5, { hours: Math.floor(shows / 60), minutes: shows % 60, size: 29, rim: 'walnut' })
    paintDoor(brush, x, y - 34, at.one)
    if (at.one > 0.05)
      paintBird(brush, x, y - 25, at.one, at.jump)
  },
}

/** Her door, in the roof. It opens to both sides. */
function paintDoor(brush: Brush, x: number, y: number, open: number) {
  outlined(brush, '#33211A', x - 9, y, 18, 17)
  const wide = Math.round(8 * (1 - open))
  if (wide > 0) {
    box(brush, WOOD.light, x - 8, y + 1, wide, 15)
    box(brush, WOOD.light, x + 8 - wide, y + 1, wide, 15)
    box(brush, YELLOW, x - 2, y + 8, 1, 2)
    box(brush, YELLOW, x + 1, y + 8, 1, 2)
  }
}

/** The cuckoo, on the end of her stick, leaning out and looking at you. Her beak is open while she says it. */
function paintBird(brush: Brush, x: number, y: number, out: number, says: number) {
  const reach = Math.round(out * 12)
  box(brush, '#C98622', x - 1, y + 2, 3, reach)
  const [left, top] = [x - 9, y - 7 + reach - Math.round(says * 2)]
  roundThing(brush, '#6FA9C9', left, top, 18, 16)
  oval(brush, '#D3EEF6', left + 4, top + 7, 10, 7)
  for (const eye of [4, 11]) {
    box(brush, '#FFFFFF', left + eye, top + 3, 3, 4)
    box(brush, PLUM, left + eye + 1, top + 4, 1, 2)
  }
  const gape = says > 0.3 ? 3 : 1
  box(brush, '#C98622', left + 7, top + 6, 4, 2)
  box(brush, YELLOW, left + 7, top + 5, 4, 2)
  if (gape > 1) {
    box(brush, '#B23F3A', left + 7, top + 7, 4, 2)
    box(brush, YELLOW, left + 7, top + 9, 4, 1)
  }
  // Her best hat, for the outing.
  box(brush, CORAL, left + 6, top - 3, 6, 3)
  box(brush, CORAL, left + 4, top - 1, 10, 1)
}

const ALARMS = [CORAL, TEAL, YELLOW, '#8FA3E8']
const MOVES = ['one', 'two', 'three', 'four'] as const
const APART = 32

export const devsFour: CloseUp = {
  paint: (brush, x, y, { minute, at }) => {
    outlined(brush, '#5B3726', x - 64, y + 20, 128, 9)
    box(brush, '#7A4A33', x - 63, y + 21, 126, 2)
    ALARMS.forEach((colour, index) => {
      const on = Math.max(0, Math.min(1, at[MOVES[index]!]))
      const left = x - 62 + index * APART
      // Each of them hops as it changes its mind.
      paintAlarm(brush, colour, left, y - 10 - Math.round(28 * on * (1 - on)), minute - 60 + on * 60, index)
      paintLabel(brush, left + 7, y + 25, on > 0.5)
    })
  },
  spots: ({ moves }) => moves.map((move, index) => ({ move, x: -64 + index * APART, y: -32, width: APART, height: 76 })),
}

function paintAlarm(brush: Brush, colour: string, x: number, y: number, shows: number, index: number) {
  const isLoud = index === 3
  for (const foot of [4, 19])
    outlined(brush, '#5A5280', x + foot, y + 25, 5, 6)
  // Two bells, or two very big bells.
  const bell = isLoud ? 13 : 10
  for (const across of isLoud ? [0, 15] : [3, 15])
    roundThing(brush, '#EBCB7A', x + across, y - (isLoud ? 9 : 5), bell, bell)
  box(brush, PLUM, x + 13, y - 6, 3, 5)
  if (index === game.AT_THE_WALL) {
    roundThing(brush, '#C98622', x, y, 28, 28)
    oval(brush, colour, x + 2, y + 2, 24, 24)
    outlined(brush, '#98A1B3', x + 10, y + 8, 8, 5)
    box(brush, PLUM, x + 13, y + 12, 2, 4)
    writeMiddle(brush, 'NO', x, y + 18, 28, PLUM)
    return
  }
  roundThing(brush, colour, x, y, 28, 28)
  clock(brush, x + 3, y + 3, { hours: Math.floor(shows / 60), minutes: Math.floor(shows) % 60, size: 22, rim: 'steel' })
}
