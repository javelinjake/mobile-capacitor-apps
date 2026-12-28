import type { Direction, Door, RoomId, Tile } from '@ld/little-fixing-core'
import { ahead, isFree, plans, printsFor, rooms, scenes, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { gameFrom, mendedBut } from './play'

/** Every way out of everywhere, walked through with a finger still on the button. */

const WAYS: Direction[] = ['up', 'down', 'left', 'right']
/** The buttons are held for this long, which is time for three doors one after another. */
const HELD_FOR = 6
const built = Object.fromEntries(plans.map(plan => [plan.id, { money: plan.money, prints: printsFor(plan), made: plan.pieces, day: 50, ...plan.choices && { choice: plan.choices[0]! } }]))
const everything = {
  day: 60,
  seen: scenes.map(({ id }) => id),
  minute: 10 * 60,
  hasTicket: true,
  open: village.areas.map(({ id }) => id),
  fitted: { ...mendedBut(), ...Object.fromEntries(village.extras.map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }])) },
  rewards: ['harbour' as const],
  place: 'works-3' as const,
  plans: built,
}
const { save } = gameFrom(everything, { room: 'bedroom', at: { x: 3, y: 3 }, facing: 'down' }).session.kept()

/** Where to stand to walk straight into it. */
function before(room: RoomId, door: Door): { at: Tile, facing: Direction } | null {
  for (const tile of door.at) {
    for (const facing of WAYS) {
      const away = ahead({ x: 0, y: 0 }, facing)
      const at = { x: tile.x - away.x, y: tile.y - away.y }
      if (isFree(rooms[room], save, at, []) && !rooms[room].doors.some(({ at: tiles }) => tiles.some(({ x, y }) => x === at.x && y === at.y)))
        return { at, facing }
    }
  }
  return null
}

const doors = Object.values(rooms).flatMap(room => room.doors.flatMap((door) => {
  // A tram, a railcar or a cable car takes you somewhere else first, and a shut door nowhere at all.
  const from = door.shut?.(save) || door.rides || (door.when && !door.when(save)) ? null : before(room.id, door)
  return from ? [{ name: `${room.id} to ${door.to.room}`, room: room.id, from }] : []
}))

describe('holding a direction through a door', () => {
  it('has a good many to try', () => {
    // 1. Set up: a village with everywhere open and everything built
    const { length } = doors

    // 2. Do one thing: look for the two that the village plans add, there and back
    const added = doors.filter(({ name }) => ['harbour to sandbank', 'sandbank to harbour', 'allotments to observatory', 'observatory to allotments'].includes(name))

    // 3. Check: they are in it, with most of the rest
    expect(length).toBeGreaterThan(40)
    expect(added).toHaveLength(4)
  })

  it.each(doors)('takes you from $name and never back again while it is held', ({ room, from }) => {
    // 1. Set up: one step from it, facing it
    const { session, pass } = gameFrom(everything, { room, ...from })
    const been: RoomId[] = [room]

    // 2. Do one thing: hold that way for a good while
    session.hold('test', from.facing)
    for (let moment = 0; moment < HELD_FOR * 10; moment++) {
      // Whoever has a word with you on the way is heard out, with the other thumb.
      if (session.getShown().line)
        session.pressA()
      pass(0.1)
      const now = session.getShown().room
      if (now !== been.at(-1))
        been.push(now)
    }
    session.hold('test', null)

    // 3. Check: you went somewhere, and nowhere twice
    expect(been.length).toBeGreaterThan(1)
    expect(new Set(been).size).toBe(been.length)
  })
})
