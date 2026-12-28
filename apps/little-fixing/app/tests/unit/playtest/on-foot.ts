import type { RoomId, Tile } from '@ld/little-fixing-core'
import type { playerOf } from '../play'
import { beside, isFree, isThere, ownTiles, rooms, same, waysFrom } from '@ld/little-fixing-core'
import { createRobot } from '../robot'

type Player = ReturnType<typeof playerOf>

/** Indoors until this minute of the day, and then to a room, by the same doors and trams as anybody. */
export function goAt(game: Player, minute: number, room: RoomId) {
  const robot = createRobot(game.session)
  robot.deal()
  while (game.shown().save.minute < minute)
    robot.deal()
  robot.goTo(room)
  robot.deal()
}

/** As often as somebody might be walking across the way there. */
const TRIES = 10

/** Beside any of these tiles and turned to face it, with A not pressed. A tap on the thing itself would press it. */
export function standBeside({ session, shown, pass }: Player, tilesNow: () => readonly Tile[]) {
  for (let tries = 0; tries < TRIES; tries++) {
    const { room, save, at } = shown()
    const walk = beside(waysFrom(rooms[room], tile => isFree(rooms[room], save, tile, session.actors), at), tilesNow())
    if (walk?.turn) {
      const stand = walk.path.at(-1) ?? at
      if (walk.path.length > 0)
        session.tap(stand)
      while (session.walker.isFollowing || session.walker.isMoving)
        pass(0.2)
      if (same(shown().at, stand)) {
        session.hold('playtest', walk.turn)
        pass(0.2)
        session.hold('playtest', null)
        return pass(0.5)
      }
    }
    pass(2)
  }
  throw new Error(`No way to stand beside it in ${shown().room}`)
}

export function standAtThing(game: Player, isIt: (thing: typeof rooms[RoomId]['things'][number]) => boolean) {
  const { room, save } = game.shown()
  const it = rooms[room].things.find(thing => isIt(thing) && isThere(save, thing))!
  standBeside(game, () => ownTiles(rooms[room], save, it))
}

export function standByAnybody(game: Player) {
  standBeside(game, () => game.session.actors.map(({ at }) => at))
}

/** On the tile below a door and facing it, having come straight up to it. Any other way in, and turning to it would be going through it. */
export function standUnder({ goTo, pass, shown }: Player, { x, y }: Tile) {
  for (let tries = 0; tries < TRIES; tries++) {
    goTo({ x, y: y + 2 })
    if (same(shown().at, { x, y: y + 2 }))
      goTo({ x, y: y + 1 })
    if (same(shown().at, { x, y: y + 1 }) && shown().facing === 'up')
      return
    pass(2)
  }
  throw new Error(`No way to stand under it in ${shown().room}`)
}
