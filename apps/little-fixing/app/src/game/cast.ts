import type { Direction, Neighbour, RoomId, Save, Tile, Village, Who } from '@ld/little-fixing-core'
import type { Coming } from './last-seen'
import { ahead, comesByTrain, doorTowards, facing, isFree, railcarRuns, rooms, waysFrom, whereIs, whoIsIn } from '@ld/little-fixing-core'
import { createLastSeen } from './last-seen'

/** Tiles a second. They are in no hurry. */
const STROLL = 2.6
/** Somebody carrying the other end keeps up with you, whatever you are on. */
const KEEP_UP = 9.5

const isSame = (tile: Tile | undefined, other: Tile) => tile?.x === other.x && tile.y === other.y

const shortest = (paths: (Tile[] | null | undefined)[]): Tile[] | undefined => paths.filter(path => path != null).sort((a, b) => a.length - b.length)[0]

/** Where people come in and go out of a room: just inside each door that is open, and off whatever runs from it. */
function waysInAndOut(id: RoomId, save: Save): Tile[] {
  const { doors, entrances } = rooms[id]
  const open = doors.filter(({ shut }) => !shut?.(save)).map(({ to }) => `from-${to.room}`)
  const names = [...open, ...(save.fitted['tram-lever'] ? ['off-the-tram'] : []), ...(railcarRuns(save) ? ['off-the-railcar'] : [])]
  return names.flatMap(name => entrances[name]?.at ?? [])
}

/** Just inside the door they come in by. You may still be standing in it, and then it is the tile beside you. */
function comeInAt(door: Tile, free: (tile: Tile) => boolean): Tile | undefined {
  return [door, ...(['up', 'down', 'left', 'right'] as const).map(way => ahead(door, way))].find(free)
}

export interface Actor extends Neighbour {
  /** The tile they are coming from, and how far along they are, from 0 to 1. */
  from: Tile
  along: number
  facing: Direction
  /** The way they turn once they get there. */
  settles: Direction
  steps: number
  path: Tile[]
  /** Walking out: gone when the path runs out. */
  isLeaving: boolean
}

/**
 * Everybody in the room with you. They are put where they belong as you walk in, unless you have only just left them
 * somewhere else, and then they come in after you. From then on they walk: to another spot as the hours pass, or out of
 * the nearest door. They step round you, and wait when there is no way.
 */
export function createCast(village: Village) {
  let room: RoomId = 'bedroom'
  let actors: Actor[] = []
  /** Whoever is going with you, in the order they walk behind you. */
  let companions: Actor[] = []
  /** Where you last stood, which is where the first of them goes next. */
  let trail: Tile | null = null
  /** Whoever you are on your way to talk to. They stand still for it. */
  let waiting: Who | null = null
  /** Whoever is on the ferry at Nether Creak, and does not count as being anywhere for now. */
  let aboard: Who | null = null
  const lastSeen = createLastSeen(STROLL)
  /** Whoever should be here and is still on their way, by the door they will come in at. */
  let coming = new Map<Who, Coming>()

  const stand = ({ who, at, facing: way }: Neighbour & { facing: Direction }): Actor =>
    ({ who, at, from: at, along: 1, facing: way, settles: way, steps: 0, path: [], isLeaving: false })

  const others = (actor: Actor) => actors.filter(other => other !== actor)

  /** `isOnFoot`: through a door, a moment after the last room, and not on a tram or after a night. */
  function enter(id: RoomId, save: Save, you: Tile, withYou: readonly Who[], extras: (Neighbour & { facing: Direction })[] = [], isOnFoot = false) {
    if (isOnFoot)
      lastSeen.saw(room, actors)
    else
      lastSeen.forget()
    room = id
    const theirs = whoIsIn(village, save, id)
    const late = theirs.flatMap(({ who }) => {
      const after = withYou.includes(who) || extras.some(extra => extra.who === who) ? null : lastSeen.comingTo(id, save, who)
      return after ? [[who, after] as const] : []
    })
    coming = new Map(late)
    const here = [...extras, ...theirs.filter(({ who }) => !coming.has(who))]
    actors = here.filter(({ who }, index) => !withYou.includes(who) && here.findIndex(other => other.who === who) === index).map(stand)
    // Back before they have moved: they are where you left them, and walk from there.
    for (const actor of actors) {
      const at = extras.some(({ who }) => who === actor.who) ? null : lastSeen.stillIn(id, actor.who)
      if (at && !others(actor).some(other => isSame(other.at, at)))
        actor.at = actor.from = at
    }
    // Somebody whose spot you are standing on stands beside you instead.
    for (const actor of actors.filter(({ at }) => at.x === you.x && at.y === you.y))
      actor.at = actor.from = besideYou(save, you, others(actor)) ?? actor.at
    companions = withYou.map(who => stand({ who, at: you, facing: 'up' }))
    trail = null
    waiting = null
    aboard = null
  }

  /** The nearest tile to you, unless you have your back to something and they would be standing in the only way out. */
  function besideYou(save: Save, you: Tile, people: Actor[]): Tile | undefined {
    const free = (tile: Tile) => isFree(rooms[room], save, tile, people)
    const [, ...nearest] = waysFrom(rooms[room], free, you).tiles
    const ways = waysInAndOut(room, save)
    const leavesAWay = (beside: Tile) => ways.some(waysFrom(rooms[room], tile => !isSame(beside, tile) && free(tile), you).to)
    return nearest.find(leavesAWay) ?? nearest[0]
  }

  /** Anybody who should be here by now walks in, by the way in nearest to where they are going. */
  function letIn(save: Save, you: Tile) {
    for (const { who, at, facing: settles } of whoIsIn(village, save, room)) {
      const following = coming.get(who)
      if ([...companions, ...actors].some(actor => actor.who === who) || (following && following.after > 0))
        continue
      const free = (tile: Tile) => !isSame(tile, you) && isFree(rooms[room], save, tile, actors)
      const doorway = following && comeInAt(following.door, free)
      const ways = doorway ? [doorway] : comesByTrain(save, who) ? [rooms.station.entrances['off-the-train']!.at] : waysInAndOut(room, save)
      // Whoever comes in after you does not wait at the door because you are in their place.
      const place = following && isSame(at, you) ? besideYou(save, you, actors) ?? at : at
      const path = free(place) && shortest(ways.filter(free).map(door => waysFrom(rooms[room], free, door).to(place)?.toSpliced(0, 0, door)))
      if (path) {
        actors = [...actors, { ...stand({ who, at: path[0]!, facing: settles }), path: path.slice(1) }]
        coming.delete(who)
      }
    }
  }

  /** Sends anybody who should be somewhere else on their way. Cheap enough to ask every village minute. */
  function send(save: Save, you: Tile) {
    letIn(save, you)
    // Two who meet head on: only one of them goes round, or they would side-step into each other for ever.
    const goingRound = new Set<Actor>()
    for (const actor of actors) {
      // On their way already, unless you have stopped in front of them, or somebody else has.
      const [before] = actor.path
      const inFront = actor.along === 1 && before ? others(actor).find(({ at }) => isSame(before, at)) : undefined
      const isStuck = isSame(before, you) || (inFront !== undefined && !goingRound.has(inFront))
      if (actor.who === waiting || actor.who === aboard || (!isStuck && (actor.path.length > 0 || actor.isLeaving)))
        continue
      const wanted = whereIs(village, save, actor.who, room)
      if (wanted?.room === room && wanted.at.x === actor.at.x && wanted.at.y === actor.at.y)
        continue
      const free = (tile: Tile) => !isSame(tile, you) && isFree(rooms[room], save, tile, others(actor))
      const ways = waysFrom(rooms[room], free, actor.at)
      if (wanted?.room === room) {
        actor.path = ways.to(wanted.at) ?? actor.path
        actor.settles = wanted.facing
      }
      else {
        // You are standing at the very door they want: they let you go first, and do not set out for another one.
        const door = wanted && doorTowards(save, room, wanted.room)
        if (door && isSame(rooms[room].entrances[`from-${door.to.room}`]?.at, you))
          continue
        // Out by the nearest way out that they can get to.
        const out = shortest(waysInAndOut(room, save).map(ways.to))
        actor.path = out ?? actor.path
        actor.isLeaving ||= out !== undefined
      }
      if (inFront && actor.path[0] !== before)
        goingRound.add(actor)
    }
  }

  function walk(actor: Actor, seconds: number, speed: number, isTaken: (tile: Tile) => boolean) {
    let left = seconds * speed
    while (left > 0) {
      if (actor.along < 1) {
        const used = Math.min(left, 1 - actor.along)
        left -= used
        actor.along = 1 - actor.along - used < 1e-9 ? 1 : actor.along + used
        if (actor.along < 1)
          return
      }
      const [next, ...rest] = actor.path
      if (!next) {
        if (!companions.includes(actor))
          actor.facing = actor.settles
        return
      }
      if (isTaken(next))
        return
      actor.facing = facing(actor.at, next) ?? actor.facing
      actor.from = actor.at
      actor.at = next
      actor.along = 0
      actor.steps++
      actor.path = rest
    }
  }

  return {
    enter,
    send,
    /** They belong in this room, and have not walked in yet. */
    isComing: (who: Who) => coming.has(who),
    /** Everybody you can talk to. */
    get people(): readonly Neighbour[] { return actors },
    /** Everybody who is standing about. Somebody on the move, or walking with you, is never in your way. */
    get standing(): readonly Neighbour[] { return actors.filter(({ who, path, along }) => who === waiting || (path.length === 0 && along === 1)) },
    get actors(): readonly Actor[] { return companions.length > 0 ? [...actors, ...companions] : actors },

    /** Whoever a tap on this tile is for. Their head is on the one above. */
    on(tile: Tile): Who | null {
      const standsOn = ({ x, y }: Tile) => actors.find(({ at }) => at.x === x && at.y === y)
      return (standsOn(tile) ?? standsOn(ahead(tile, 'down')))?.who ?? null
    },

    /** Whoever you tapped, until you have been to them or thought better of it. */
    get waitingFor() { return waiting },

    /** You are on your way to somebody, who stops where they are until you have been. Nobody, once you have not. */
    waitFor(who: Who | null) {
      waiting = who
      for (const actor of actors.filter(candidate => candidate.who === who)) {
        actor.path = []
        actor.isLeaving = false
        actor.settles = actor.facing
      }
    },

    /** Somebody is on a boat, and goes nowhere on foot until they land. Nobody, once nobody is. */
    board(who: Who | null) {
      aboard = who
      for (const actor of actors.filter(candidate => candidate.who === who))
        actor.path = []
    },

    get isAboard() { return aboard !== null },

    /** Off the boat, on to this tile, and on with wherever they were going. Somebody who was indoors is out here from now on. */
    land(who: Who, at: Tile) {
      aboard = null
      const before = actors.find(actor => actor.who === who) ?? stand({ who, at, facing: 'right' })
      actors = [...actors.filter(actor => actor.who !== who), { ...before, at, from: at, along: 1, path: [], isLeaving: false }]
    },

    /** You have stepped on to a new tile: whoever is with you follows into the one you left, and whoever is behind them into theirs. */
    follow(from: Tile) {
      let next = from
      for (const companion of trail?.x !== from.x || trail.y !== from.y ? companions : []) {
        const left = companion.path.at(-1) ?? companion.at
        companion.path = [...companion.path, next].slice(-3)
        next = left
      }
      trail = from
    },

    /** True when somebody has just got to where they were going. */
    advance(seconds: number, you: Tile): boolean {
      lastSeen.pass(seconds)
      for (const one of coming.values())
        one.after -= seconds
      const walking = actors.filter(({ path, along }) => path.length > 0 || along < 1)
      for (const actor of actors)
        walk(actor, seconds, STROLL, tile => isSame(tile, you) || others(actor).some(({ at }) => at.x === tile.x && at.y === tile.y))
      for (const companion of companions)
        walk(companion, seconds, KEEP_UP, () => false)
      if (actors.some(({ isLeaving, path, along }) => isLeaving && path.length === 0 && along === 1))
        actors = actors.filter(({ isLeaving, path, along }) => !(isLeaving && path.length === 0 && along === 1))
      return walking.some(({ path, along }) => path.length === 0 && along === 1)
    },
  }
}

export type Cast = ReturnType<typeof createCast>
