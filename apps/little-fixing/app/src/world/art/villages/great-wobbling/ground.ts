import type { Front } from '../../kit/buildings'
import type { Brush } from '../../paint'
import { building, buildingLit } from '../../kit/buildings'
import { flowerBox } from '../../kit/openings'
import { railway } from '../../kit/roads'
import { boards, line, roundThing } from '../../kit/shapes'
import { PAINTS } from '../../kit/signs'
import { snowAlong } from '../../kit/snow'
import { box, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../../paint'
import { BRIDGE, CAFE, CLIMB, DECK, DECKS, DOCK, LEVEL, PLATFORM_PICTURE, TROLLEY } from './layout'
import { cliff, mountain, valley } from './mountain'

/** Great Wobbling: everything about it that never moves, which is not much of it. */

const { left: BEFORE, top: ABOVE, width: WIDE, height: TALL } = PLATFORM_PICTURE
const LEFT = -BEFORE
const TOP = -ABOVE
const BOTTOM = TALL - ABOVE

/** A café with its shutters painted, and hearts cut in them by somebody with a steadier hand than most. */
const FRONT: Front = {
  width: CAFE.width,
  height: CAFE.height,
  wall: 'cream',
  finish: 'boards',
  foot: 'stone',
  roof: { colour: 'red', deep: 30, lean: 12 },
  chimneys: [128],
  doors: [{ x: CAFE.door, colour: PAINTS.teal, isGlazed: true }],
  windows: [{ x: 40, y: 18, width: 18, height: 17, curtains: PAINTS.coral }, { x: 102, y: 18, width: 18, height: 17, curtains: PAINTS.coral }],
  more: shutters,
}

export function paintPlatform() {
  return picture(WIDE, TALL, (brush) => {
    brush.translate(BEFORE, ABOVE)
    mountain(brush, LEFT, TOP, WIDE)
    valley(brush, LEFT, 96, WIDE, BOTTOM)
    cliff(brush, LEFT, WIDE)
    cable(brush)
    theLine(brush)
    bridges(brush)
    DECKS.forEach(({ left, right }) => deck(brush, left, right))
    rail(brush)
    shed(brush)
    building(brush, CAFE.x, DECK.back, FRONT)
    levelsFrame(brush)
    dock(brush)
  })
}

/** Long ones, because it was a long way to carry them and nobody wanted to do it twice. */
const BOARDS = { tall: 10, about: 128, gap: '#A8764A', faces: ['#D3A06A', '#CB965F', '#D8A874', '#CB965F'], nail: '#8D5D39' }

/** Boards, with an edge you can feel through your boots. */
function deck(brush: Brush, left: number, right: number) {
  const { back, front } = DECK
  box(brush, PLUM, left - 1, back - 2, right - left + 2, front - back + 10)
  boards(brush, left, back - 2, right - left, front - back + 2, BOARDS, 885)
  box(brush, CREAM, left, front - 4, right - left, 3)
  box(brush, 'rgba(32, 18, 58, 0.24)', left, front - 1, right - left, 1)
  box(brush, '#A2683A', left, front, right - left, 7)
  box(brush, '#B87A52', left, front, right - left, 1)
  for (let bolt = left + 8; bolt < right; bolt += 24)
    box(brush, '#5B3426', bolt, front + 3, 2, 2)
  // Which way is out.
  for (const side of [left, right - 3])
    box(brush, 'rgba(255, 243, 220, 0.55)', side, back, 3, front - back - 4)
  snowAlong(brush, left, front - 3, right - left, 2)
}

/** In front of all three, and right across the gaps: the workbench goes along it. */
function rail(brush: Brush) {
  const [from, to] = [DECKS[0].left - 6, DECKS[2].right + 6]
  shade(brush, from, TROLLEY.feet + 2, to - from, 4, 0.2)
  outlined(brush, '#7A4A33', from, TROLLEY.feet - 9, to - from, 11)
  box(brush, '#9C6242', from + 1, TROLLEY.feet - 8, to - from - 2, 2)
  box(brush, '#C9CED8', from + 1, TROLLEY.feet - 3, to - from - 2, 2)
  box(brush, '#6B748A', from + 1, TROLLEY.feet - 1, to - from - 2, 1)
  for (const stop of [from, to - 6]) {
    outlined(brush, '#B23F3A', stop, TROLLEY.feet - 15, 7, 13)
    box(brush, CREAM, stop + 1, TROLLEY.feet - 11, 5, 3)
  }
}

function bridges(brush: Brush) {
  const { top, bottom } = BRIDGE
  for (const [from, to] of [[DECKS[0].right, DECKS[1].left], [DECKS[1].right, DECKS[2].left]] as const) {
    box(brush, 'rgba(32, 18, 58, 0.2)', from, bottom + 14, to - from, 5)
    box(brush, PLUM, from, top - 1, to - from, bottom - top + 6)
    for (let plank = from; plank < to; plank += 6) {
      box(brush, plank % 12 === 0 ? '#D3A06A' : '#C6925C', plank, top, 5, bottom - top)
      box(brush, '#8D5D39', plank, bottom, 5, 4)
      box(brush, '#A8764A', plank + 2, top + 3, 1, 1)
      box(brush, '#A8764A', plank + 2, bottom - 4, 1, 1)
    }
    snowAlong(brush, from, bottom - 1, to - from, 2)
  }
}

/** The end of the line, on its own legs, and there is not much of anything after it. */
function theLine(brush: Brush) {
  const to = 148
  for (let leg = LEFT + 6; leg < DECKS[0].left; leg += 30) {
    line(brush, PLUM, leg, 92, leg - 4, 178, 5)
    line(brush, '#7A4A33', leg + 1, 92, leg - 3, 176, 3)
    line(brush, '#5B3426', leg, 120, leg + 28, 104, 2)
  }
  box(brush, PLUM, LEFT, 90, DECKS[0].left - LEFT, 7)
  box(brush, '#8A5A3C', LEFT, 91, DECKS[0].left - LEFT, 5)
  railway(brush, LEFT, DECK.back - 27, to - LEFT)
  outlined(brush, '#7A4A33', to - 4, DECK.back - 34, 6, 26)
  outlined(brush, '#B23F3A', to - 10, DECK.back - 32, 16, 7)
  for (const stripe of [to - 7, to])
    box(brush, CREAM, stripe, DECK.back - 31, 3, 5)
}

/** Where the shovels live, 44 wide. */
const SHED = { x: 160, width: 46, height: 34 }
function shed(brush: Brush) {
  const { x, width, height } = SHED
  building(brush, x, DECK.back, { width, height, wall: 'mint', finish: 'boards', roof: { colour: 'red', deep: 18, lean: 8 } })
  outlined(brush, '#7A4A33', x + 3, DECK.back - 27, 13, 27)
  for (const board of [7, 11])
    box(brush, '#5B3426', x + board, DECK.back - 26, 1, 25)
  box(brush, YELLOW, x + 13, DECK.back - 15, 1, 3)
}

function shutters(brush: Brush, x: number, y: number) {
  for (const along of [31, 60, 93, 122]) {
    outlined(brush, '#2B8C7E', x + along, y + 17, 7, 19)
    box(brush, '#48BDAA', x + along + 1, y + 18, 5, 1)
    for (const [across, down] of [[2, 23], [4, 23], [2, 24], [3, 24], [4, 24], [3, 25]] as const)
      box(brush, CREAM, x + along + across, y + down, 1, 1)
  }
  for (const along of [38, 100])
    flowerBox(brush, x + along, y + 37, 22)
}

/** What the level hangs from: two brackets, off the front of the roof. */
function levelsFrame(brush: Brush) {
  for (const x of [LEVEL.x + 8, LEVEL.x + LEVEL.width - 12])
    box(brush, PLUM, x, LEVEL.y - 5, 4, 8)
}

const POSTS = [DOCK.x - 34, DOCK.x + 29]
/** Where the cable leaves the dock, and where it goes to. */
export const CABLE = { from: { x: DOCK.x, y: 28 }, to: { x: DOCK.x + CLIMB.x + 8, y: 28 + CLIMB.y + 30 } }

/** Up over the meadow and the rock, to a hut that is a good deal bigger when you get there. */
function cable(brush: Brush) {
  const { from, to } = CABLE
  outlined(brush, '#7A4A33', to.x - 12, to.y - 4, 34, 22)
  for (let board = to.x - 8; board < to.x + 20; board += 5)
    box(brush, '#5B3426', board, to.y - 3, 1, 20)
  for (let row = 0; row < 12; row++)
    box(brush, row === 0 ? PLUM : '#C4603C', to.x - 16 + Math.max(0, 9 - row), to.y - 15 + row, 42 - Math.max(0, 9 - row) * 2, 1)
  box(brush, PLUM, to.x - 16, to.y - 4, 42, 1)
  snowAlong(brush, to.x - 6, to.y - 14, 24, 4)
  box(brush, '#3E2A3A', to.x - 5, to.y + 3, 14, 15)
  for (const side of [-3, 3])
    line(brush, side < 0 ? '#4A4358' : '#6B748A', from.x + side, from.y, to.x + side * 0.7, to.y)
}

/** Two posts, a beam, and the big wheel that the cable goes round. The car stands in the gap. */
function dock(brush: Brush) {
  const { back } = DECK
  shade(brush, POSTS[0]! - 2, back - 3, 78, 6, 0.3)
  outlined(brush, '#5A5280', DOCK.x - 24, back - 8, 48, 8)
  box(brush, '#7D74A8', DOCK.x - 23, back - 7, 46, 1)
  for (let stripe = DOCK.x - 22; stripe < DOCK.x + 20; stripe += 10)
    box(brush, YELLOW, stripe, back - 4, 5, 2)
  for (const post of POSTS) {
    outlined(brush, '#A2683A', post, 14, 7, back - 14)
    box(brush, '#B87A52', post + 1, 15, 2, back - 17)
    line(brush, '#7A4A33', post + 3, 34, post + (post < DOCK.x ? 14 : -8), 22, 2)
  }
  outlined(brush, '#A2683A', POSTS[0]! - 6, 10, 82, 9)
  box(brush, '#B87A52', POSTS[0]! - 5, 11, 80, 2)
  snowAlong(brush, POSTS[0]! - 5, 11, 80, 3)
  roundThing(brush, '#5A5280', DOCK.x - 11, 17, 22, 13)
  roundThing(brush, '#98A1B3', DOCK.x - 8, 19, 16, 9)
  roundThing(brush, YELLOW, DOCK.x - 3, 21, 6, 5)
}

/** After dark: both of the café's windows, and its door. */
export function paintPlatformLit() {
  return picture(WIDE, TALL, (brush) => {
    brush.translate(BEFORE, ABOVE)
    buildingLit(brush, CAFE.x, DECK.back, FRONT)
    // A hut a long way up, and a village a long way down.
    box(brush, '#FFD98A', CABLE.to.x - 3, CABLE.to.y + 5, 10, 8)
    for (const [x, y] of [[555, 338], [571, 332], [585, 342], [603, 334], [563, 348]] as const)
      box(brush, '#FFE08A', x, y, 2, 2)
  })
}
