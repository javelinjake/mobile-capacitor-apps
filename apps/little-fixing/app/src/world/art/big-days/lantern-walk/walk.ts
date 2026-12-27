import type { lanternGame, RoomId, Save } from '@ld/little-fixing-core'
import type { Heading, Path } from '../../../stroll'
import type { Brush } from '../../paint'
import type { Person } from '../../people'
import type { Holder } from './pane'
import type { QuayShown } from './quay'
import { lanternGame as game } from '@ld/little-fixing-core'
import { alongPath, createStroll, longAs } from '../../../stroll'
import { addLight, paintGlow } from '../../kit/glow'
import { box, CORAL, picture, PLUM } from '../../paint'
import { paintPerson, paintPlayer } from '../../people'
import { holderRoom, lanternHolder, paintLitPane, SPILLS } from './pane'
import { createQuay } from './quay'

/** Everybody walking down through the village in the dark, in a line, each behind a lantern on a stick. Yours is at the front. */

const TILE = 16
/** The path in tiles, by the middle of each. */
const tiles = (...corners: (readonly [number, number])[]): Path => corners.map(([x, y]) => [x * TILE + 8, y * TILE + 12])

/** Round the marrow, on the round bit of path. */
const ROUND: (readonly [number, number])[] = [[20, 20], [17, 19], [15, 16.5], [15.2, 13], [18, 11], [21, 11], [24, 13], [24.6, 16.5], [22.5, 19], [20, 20]]

export type LegId = 'allotments' | 'marrow' | 'street' | 'harbour'

interface Leg {
  room: RoomId
  path: Path
  /** How far along the front of the line is as you first see it. */
  from: number
}

const LEGS: Record<LegId, Leg> = {
  allotments: { room: 'allotments', path: tiles([25, 20], [20, 20], [20, 22], [4, 22], [4, 35]), from: 90 },
  marrow: { room: 'allotments', path: tiles([26, 20], ...ROUND, ...ROUND, ...ROUND), from: 150 },
  street: { room: 'street', path: tiles([6, -6], [6, 11], [60, 11]), from: 190 },
  harbour: { room: 'harbour', path: tiles([-14, 21.6], [31, 21.6]), from: 330 },
}

/** Pixels a second: slower than you walk by yourself, because somebody always has a shoe undone. */
const PACE = 19
/** From one of them to the next. */
const APART = 17
/** Pixels from one foot to the other. */
const STRIDE = 5

/** The blue of ten past six in October, with the street lamps turned down to let the lanterns by. */
const NIGHT = { colour: [82, 88, 150], lamps: 0.45, shadows: 1 } as const

interface Carried {
  person: Person
  /** The lantern on its stick, painted once. The bottom of it is `up` over the ground. */
  lantern: HTMLCanvasElement
  spill: HTMLCanvasElement
  size: number
  isYours: boolean
}

/** How high a hand is, and how high the end of the stick is held over the hand. */
const HAND = 11
const REACH = 2

function lanternOnAHook(lantern: lanternGame.Lantern, size: number, tint: lanternGame.Tint, holder: Holder): HTMLCanvasElement {
  const { side, top, bottom } = holderRoom(size)
  const wide = game.ACROSS * size
  return picture(wide + side * 2, wide + top + bottom, (brush) => {
    lanternHolder(brush, side, top, size, holder, tint === 'amber' ? CORAL : PLUM)
    brush.drawImage(paintLitPane(lantern, size, tint), side, top)
  })
}

/** Lit on the ground as they pass, and how far away each lantern can be seen. */
const POOL = { yours: { x: 46, y: 26 }, theirs: { x: 26, y: 16 } }

export function createWalk(leg: LegId, save: Save, lantern: lanternGame.Lantern, holder: Holder, walkers: readonly lanternGame.Walker[]) {
  const { room, path, from } = LEGS[leg]
  const stroll = createStroll(room, save, { ...NIGHT, colour: [...NIGHT.colour] })
  const line: Carried[] = [
    { person: paintPlayer(), lantern: lanternOnAHook(lantern, 2, 'amber', holder), spill: paintGlow(30, 30, SPILLS.amber, 0.55), size: 2, isYours: true },
    ...walkers.map(({ who, tint, lantern: theirs }) => ({ person: paintPerson(who), lantern: lanternOnAHook(theirs, 1, tint, 'printed'), spill: paintGlow(15, 15, SPILLS[tint], 0.5), size: 1, isYours: false })),
  ]
  const furthest = longAs(path) - 30
  const hasMoths = game.howItShines(lantern) === 'bright'

  /** `seconds` is how long they have been walking. With things calm they are standing in the line for a moment, all of it to be seen. */
  return (brush: Brush, size: { width: number, height: number }, seconds: number, isCalm: boolean) => {
    const front = Math.min(furthest, from + seconds * PACE)
    const isWalking = !isCalm && front < furthest
    const places = line.map((carried, index) => {
      // Not quite evenly, because it never is.
      const far = front - index * APART - (index > 0 ? 8 + (index * 7) % 5 : 0)
      const { x, y, heading } = alongPath(path, Math.max(0, far))
      const step = Math.floor(far / STRIDE + index * 0.5)
      return { ...carried, index, x: Math.round(x), y: Math.round(y), heading, step, isHere: far > 0 }
    }).filter(({ isHere }) => isHere)
    // A little behind the front, so that you see who is following you.
    const eye = alongPath(path, Math.max(0, front - Math.min(70, size.width * 0.3)))

    const window = stroll(brush, size, {
      // Higher than their feet: there is more to see over their heads than there is in the road.
      at: { x: eye.x, y: eye.y - 14 - size.height * 0.12 },
      seconds: isCalm ? 0 : seconds,
      isCalm,
      strollers: places.map(({ person, heading, step, x, y }) => ({ canvas: person[heading][isWalking ? step % 2 === 0 ? 'left' : 'right' : 'stand'], x, feet: y })),
      glows: places.map(({ x, y, isYours }) => ({ x, y: y - 4, reach: isYours ? POOL.yours : POOL.theirs })),
    })

    // The lanterns are over everything. They are the light.
    for (const { x, y, heading, lantern: theirs, spill, step, index, isYours } of [...places].reverse()) {
      const sway = isWalking ? Math.round(Math.sin(seconds * 2.6 + index * 1.7)) : 0
      const { hand, tip } = stickFor(x - window.x, y - window.y, heading, theirs.height, isYours)
      stick(brush, hand, tip)
      const [left, top] = [Math.round(tip.x - theirs.width / 2) + sway, tip.y + (isWalking && step % 2 === 0 ? 1 : 0)]
      addLight(brush, spill, left + theirs.width / 2, top + theirs.height / 2, 0.9)
      brush.drawImage(theirs, left, top)
    }
    if (hasMoths && places[0])
      moths(brush, places[0].x - window.x, places[0].y - window.y - 40, isCalm ? 0 : seconds)
  }
}

/** Where they hold it, and where the hook is. It goes up beside them, so that nobody has a lantern in front of their face. */
function stickFor(x: number, y: number, heading: Heading, tall: number, isYours: boolean) {
  const side = { right: 5, left: -5, down: -5, up: 5 }[heading]
  const ahead = { right: 5, left: -5, down: -3, up: 3 }[heading]
  return {
    hand: { x: x + side, y: y - HAND },
    tip: { x: x + side + ahead * (isYours ? 2 : 1), y: y - 27 - REACH - tall },
  }
}

function stick(brush: Brush, hand: { x: number, y: number }, tip: { x: number, y: number }) {
  const tall = hand.y - tip.y
  for (let row = 0; row <= tall; row++) {
    const x = Math.round(hand.x + (tip.x - hand.x) * (row / tall) ** 3)
    box(brush, row % 9 === 4 ? '#8A5A3C' : '#C08A54', x, hand.y - row, 1, 1)
  }
}

const MOTHS = [[0, 1.3, 22], [2.1, 1.7, 17], [4, 1.1, 26], [1.1, 2, 13], [5.2, 1.5, 20], [3.1, 1.2, 30], [0.6, 1.9, 24]] as const

/** Round and round, at their own speeds. */
function moths(brush: Brush, x: number, y: number, seconds: number) {
  for (const [start, speed, far] of MOTHS) {
    const turn = start + seconds * speed
    const [across, down] = [Math.round(Math.cos(turn) * far), Math.round(Math.sin(turn * 1.3) * far * 0.6)]
    const isOpen = Math.floor(seconds * 7 + start) % 2 === 0
    box(brush, '#FFF3DC', x + across, y + down, 1, 1)
    box(brush, '#D8C9AC', x + across - 1, y + down - (isOpen ? 1 : 0), 1, 1)
    box(brush, '#D8C9AC', x + across + 1, y + down - (isOpen ? 1 : 0), 1, 1)
  }
}

export interface WayShown extends QuayShown { save: Save }

/** Any part of the way, ready to be painted over and over: `seconds` since you came to it, and whether things should be calm. */
export function createPart(at: LegId | 'quay', shown: WayShown) {
  return at === 'quay' ? createQuay(shown) : createWalk(at, shown.save, shown.lantern, shown.holder, shown.walkers)
}
