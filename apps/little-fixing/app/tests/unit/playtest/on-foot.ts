import type { RoomId, Tile } from '@ld/little-fixing-core'
import type { playerOf } from '../play'
import { beside, isFree, isThere, ownTiles, rooms, waysFrom } from '@ld/little-fixing-core'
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

/** Beside any of these tiles and turned to face it, with A not pressed. A tap on the thing itself would press it. */
function standBeside({ session, shown, pass }: Player, tiles: readonly Tile[]) {
  const { room, save, at } = shown()
  const people = session.actors
  const walk = beside(waysFrom(rooms[room], tile => isFree(rooms[room], save, tile, people), at), tiles)
  if (!walk?.turn)
    throw new Error(`No way to stand beside it in ${room}`)
  if (walk.path.length > 0)
    session.tap(walk.path.at(-1)!)
  while (session.walker.isFollowing || session.walker.isMoving)
    pass(0.2)
  session.hold('playtest', walk.turn)
  pass(0.2)
  session.hold('playtest', null)
  pass(0.5)
}

export function standAtThing(game: Player, isIt: (thing: typeof rooms[RoomId]['things'][number]) => boolean) {
  const { room, save } = game.shown()
  standBeside(game, ownTiles(rooms[room], save, rooms[room].things.find(thing => isIt(thing) && isThere(save, thing))!))
}

export function standByAnybody(game: Player) {
  standBeside(game, game.session.actors.map(({ at }) => at))
}
