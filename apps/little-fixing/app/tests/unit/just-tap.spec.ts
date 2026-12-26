import type { RoomId, Screen, Tile } from '@ld/little-fixing-core'
import type { Box } from '@/lib/layout'
import type { Size } from '@/lib/prefs'
import { isFree, isThere, rooms, waysFrom } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { NEAR_BUTTON, offRound } from '@/features/buttons/near'
import { layoutFor } from '@/lib/layout'
import { cameraAt } from '@/world/camera'
import { places } from '@/world/places'
import { gameFrom, mendedBut } from './play'
import { choices, half, isIn, placedOn, screens, smallest } from './sideways'

/** Everything mended and every way open, so there is as much to get to as there ever is. */
const { save } = gameFrom({ day: 60, fitted: mendedBut() }, { room: 'bedroom', at: { x: 5, y: 5 }, facing: 'down' }).shown()

const ART = 16
/** Points kept clear under a map with a way out at the bottom: the bar with the words, as the page has it. */
const ACTION_BAR = 68
/** Tiles away. From further off you walk nearer before you tap something. */
const CLOSE = 6
const isClose = (one: Tile, other: Tile) => Math.abs(one.x - other.x) + Math.abs(one.y - other.y) <= CLOSE

/** For each way in, everywhere you can walk to from it, where you come in first. The same on every phone, so it is worked out once. */
const floorsOf = Object.fromEntries(Object.values(rooms).map(room => [
  room.id,
  Object.values(room.entrances).map(({ at }) => waysFrom(room, tile => isFree(room, save, tile, []), at).tiles),
])) as Record<RoomId, (readonly Tile[])[]>

type IsTaken = (x: number, y: number) => boolean

/** Which taps never get to a thing in the village, and which never get to open ground: a near miss of A or B counts as it. */
function takenBy(screen: Screen, size: Size, isSwapped: boolean): { things: IsTaken, ground: IsTaken } {
  const { left, top, width, height } = placedOn(screen, size, isSwapped).press.buttons
  const drawn = height / 162
  const round = (across: number, isOnTheLeft: boolean, down: number): Box =>
    ({ left: isOnTheLeft ? left : left + width - across * drawn, top: top + down * drawn, width: across * drawn, height: across * drawn })
  const buttons = [round(66, !isSwapped, 0), round(98, isSwapped, 162 - 98)]
  const { edge } = layoutFor(screen)
  const controls = { left: screen.width - edge.right - 112 - 8, top: screen.safe.top + 10 - 8, width: 112 + 16, height: 44 + 16 }
  const within = (off: number) => (x: number, y: number) => isIn(controls, x, y) || buttons.some(button => offRound(button, x, y) <= off)
  return { things: within(0), ground: within(NEAR_BUTTON) }
}

/**
 * The doors and things in a room that you can never tap from close by, wherever tapping the ground gets you to stand. Each
 * way in is tried by itself: a room you can get out of from one door is no help to somebody who came in by another.
 */
function outOfReach(id: RoomId, screen: Screen, isTaken: { things: IsTaken, ground: IsTaken }): string[] {
  const { edge, view } = layoutFor(screen)
  const room = rooms[id]
  const { bounds, hasWayOutBelow } = places[id]
  const map = { ...bounds, height: bounds.height + (hasWayOutBelow ? Math.ceil((edge.bottom + ACTION_BAR) / view.scale) : 0) }

  const isOnScreen = (look: Tile, { x, y }: Tile) =>
    (x + 1) * ART > look.x && (y + 1) * ART > look.y && x * ART < look.x + view.width && y * ART < look.y + view.height
  /** Whether half of a tile or more is on the screen and in the open, with the picture here. */
  const canTap = (look: Tile, tile: Tile, isUnder: IsTaken) => {
    if (!isOnScreen(look, tile))
      return false
    const quarters = [0, 1, 2, 3].map(step => (step + 0.5) / 4)
    const points = quarters.flatMap(across => quarters.map(down => [((tile.x + across) * ART - look.x) * view.scale, ((tile.y + down) * ART - look.y) * view.scale] as const))
    return points.filter(([x, y]) => x > 0 && y > 0 && x < screen.width && y < screen.height && !isUnder(x, y)).length >= 8
  }

  const goals = [
    ...room.doors.map(({ name, at, tap = [] }) => ({ name, tiles: [...at, ...tap] })),
    ...room.things.filter(thing => isThere(save, thing)).map(({ id: name, at, tap = [] }) => ({ name, tiles: [...at, ...tap] })),
  ]
  const lostFrom = (floor: readonly Tile[]) => {
    const been = floor.slice(0, 1)
    const known = new Set(been)
    let left = goals
    for (let next = 0; next < been.length && left.length > 0; next++) {
      const at = been[next]!
      const look = cameraAt(map, view, { x: at.x * ART + ART / 2, y: at.y * ART + ART - 12 })
      left = left.filter(({ tiles }) => !tiles.some(tile => isClose(at, tile) && canTap(look, tile, isTaken.things)))
      for (const tile of floor.filter(candidate => !known.has(candidate) && canTap(look, candidate, isTaken.ground))) {
        known.add(tile)
        been.push(tile)
      }
    }
    return left.map(({ name }) => `${id}: ${name}`)
  }
  return [...new Set(floorsOf[id].flatMap(lostFrom))]
}

const everywhere = Object.keys(rooms) as RoomId[]

/** Everything out of reach on this phone, with buttons of every size on either side. */
const lostOn = (screen: Screen) => choices.flatMap(({ size, isSwapped }) => everywhere.flatMap(id => outOfReach(id, screen, takenBy(screen, size, isSwapped))))

describe('somebody who walks only by tapping', () => {
  it.each(screens)('can get to every door and every thing there is on %s, with buttons of any size on either side', (_, screen) => {
    // 1. Set up: this phone on its side, and where a tap is taken by A, B or Controls

    // 2. Do one thing: in every room, tap from place to place as far as it goes, and look for what can never be tapped
    const lost = lostOn(screen)

    // 3. Check: nothing
    expect(lost).toEqual([])
  })

  it.each([smallest, half])('can get through every door, and to every job, on %s', (_, screen) => {
    // 1. Set up: a screen so small that large buttons are over a quarter of it, and what there is in a room only to look at
    const scenery = everywhere.flatMap(id => rooms[id].things.filter(({ use }) => use.kind === 'look').map(({ id: name }) => `${id}: ${name}`))

    // 2. Do one thing: the same
    const lost = lostOn(screen)

    // 3. Check: nothing but a lamp or two
    expect(lost.filter(name => !scenery.includes(name))).toEqual([])
  })

  it('would be stuck if the whole corner round A and B were quiet, which is why it is not', () => {
    // 1. Set up: a small phone, and a corner that takes every tap in it
    const [, screen] = screens[0]!
    const { corner } = placedOn(screen, 'medium', false).press
    const isQuiet: IsTaken = (x, y) => isIn(corner, x, y)

    // 2. Do one thing: look for what could never be tapped at the allotments
    const lost = outOfReach('allotments', screen, { things: isQuiet, ground: isQuiet })

    // 3. Check: the way to the high street
    expect(lost).toContain('allotments: The high street')
  })
})
