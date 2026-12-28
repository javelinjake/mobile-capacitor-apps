import type { Room, RoomId, Save, Tile, Who } from '../src'
import { describe, expect, it } from 'vitest'
import { ahead, canGo, doorOn, doorsOf, everyPart, isFree, isThere, partsOf, rooms, scenes, village, villages, waysFrom, whereIs, whoIsIn } from '../src'
import { afterwards, allPlans, everywhere, fitted, printers, saveWith } from './save-with'

const everyJob = everyPart(village)
/** The village before anything is mended, half way, and with every one of the 60 in, and the villages': a map has to work in all three. */
const half = village.parts.slice(0, 30).map(({ id }) => id)
const mended = saveWith({ fitted: fitted(...everyJob.map(({ id }) => id)), open: everywhere, hasTicket: true, place: 'works-3', printers: printers(24), day: 60 })
const moments: Record<string, Save> = {
  'on the first morning': saveWith(),
  'half way': saveWith({ fitted: fitted(...half), open: ['home', 'street', 'harbour', 'allotments'], hasTicket: true, place: 'garage', printers: printers(4), day: 20 }),
  'with everything mended': mended,
}
/** The village plans: none begun, and then every one of them with pegs in, half built and done. */
const built: Record<string, Save> = {
  'with none of the village plans begun': mended,
  'with pegs in for all twelve of the plans': { ...mended, plans: allPlans('pegs') },
  'with all twelve of the plans half built': { ...mended, plans: allPlans('half') },
  'with all twelve of the plans done': { ...mended, plans: allPlans('done') },
}
const allDone = built['with all twelve of the plans done']!
const everyRoom = Object.values(rooms)
const show = (room: Room, tile: Tile) => `${room.id} ${tile.x},${tile.y}`
const around = (tile: Tile) => (['up', 'down', 'left', 'right'] as const).map(way => ahead(tile, way))

/** Everywhere you can stand in a room, from any way in, with nobody else about. */
function reached(room: Room, save: Save): (tile: Tile) => boolean {
  const ways = Object.values(room.entrances).map(({ at }) => waysFrom(room, tile => isFree(room, save, tile, []), at))
  return tile => ways.some(way => way.to(tile) !== null)
}

describe.each(everyRoom.map(room => [room.id, room] as const))('the map of %s', (_, room) => {
  it('is the size it says, and everything on it has a name of its own', () => {
    // 1. Set up: this map
    const { map, width, height, things } = room

    // 2. Do one thing: measure it
    const sizes = new Set(map.map(row => row.length))

    // 3. Check: every row is as wide as it says, there are as many as it says, and no two things share a name
    expect([...sizes]).toEqual([width])
    expect(map).toHaveLength(height)
    expect(new Set(things.map(({ id }) => id)).size).toBe(things.length)
  })

  it.each(Object.entries({ ...moments, ...built }))('lets you reach everything on it %s', (_, save) => {
    // 1. Set up: just inside, by whichever way in
    const canStand = reached(room, save)
    const canUse = (tile: Tile) => around(tile).some(canStand)

    // 2. Do one thing: look for what you cannot get to
    const lost = [
      ...room.things.filter(thing => isThere(save, thing) && !thing.at.some(canUse)).map(({ id }) => id),
      ...doorsOf(room, save).filter(({ at }) => !at.some(canUse)).map(({ name }) => name),
      ...Object.entries(room.spots).filter(([, { at }]) => !canUse(at)).map(([name]) => name),
    ]

    // 3. Check: there is nothing
    expect(lost).toEqual([])
  })

  it.each(Object.entries(built))('lets you cross it from any way in to any other, %s', (_, save) => {
    // 1. Set up: the village at the end, and every way in here
    const ins = Object.entries(room.entrances)

    // 2. Do one thing: walk from the first to each of the others
    const ways = waysFrom(room, tile => isFree(room, save, tile, []), ins[0]![1].at)
    const cutOff = ins.filter(([, { at }]) => ways.to(at) === null).map(([name]) => name)

    // 3. Check: none is cut off
    expect(cutOff).toEqual([])
  })

  it('never has anybody, or you, walking in on top of a thing', () => {
    // 1. Set up: everywhere a person or you can be put, at every stage
    const places = [...Object.values(room.entrances), ...Object.values(room.spots)]

    // 2. Do one thing: look for one that is taken
    const taken = Object.values({ ...moments, ...built }).flatMap(save => places.filter(({ at }) => !isFree(room, save, at, [])).map(({ at }) => show(room, at)))

    // 3. Check: none is
    expect(taken).toEqual([])
  })

  it('has every door leading to a way in on the other side, and back', () => {
    // 1. Set up: its doors
    const { doors } = room

    // 2. Do one thing: go through each, and look for the way back
    const broken = doors.filter(({ to }) => {
      const beyond = rooms[to.room]
      return !beyond.entrances[to.entrance] || !beyond.doors.some(door => door.to.room === room.id)
    })

    // 3. Check: they all go somewhere, and nowhere is one way
    expect(broken.map(({ name }) => name)).toEqual([])
  })

  it('puts you down clear of the door you came in by, so you do not walk straight back out', () => {
    // 1. Set up: everywhere you come in
    const ins = Object.values(room.entrances)

    // 2. Do one thing: find any that stand in a doorway, or face one, with every way there will ever be
    const inTheWay = ins.filter(({ at, facing }) => doorOn(room, allDone, at) || doorOn(room, allDone, ahead(at, facing)))

    // 3. Check: there are none
    expect(inTheWay).toEqual([])
  })
})

describe('the village as a whole', () => {
  it('has every broken thing in one room, in the place its job says', () => {
    // 1. Set up: every broken thing on every map, less what side quests add (`quest-places.spec.ts`)
    const jobs = everyJob.filter(({ comesFrom }) => !comesFrom)
    const found = everyRoom.flatMap(room => room.things.flatMap(({ use }) => use.kind === 'part' && jobs.some(({ id }) => id === use.part) ? [[use.part, room.area] as const] : []))

    // 2. Do one thing: put them in the order of the pegboard
    const areas = jobs.map(({ id }) => found.filter(([part]) => part === id).map(([, area]) => area))

    // 3. Check: each is there once, where it should be. The lighthouse door has its handle on the harbour side.
    expect(areas).toEqual(jobs.map(({ id, area }) => [id === 'lighthouse-door-handle' ? 'harbour' : area]))
    expect(found).toHaveLength(60 + afterwards.length + villages.flatMap(partsOf).length)
  })

  it('leaves room for whoever asked to come and watch it go in', () => {
    // 1. Set up: every broken thing and the people who come to see it mended
    const needed = everyRoom.flatMap(room => room.things.flatMap(({ use }) => use.kind === 'part' ? [[room, `by-${use.part}`] as const] : []))

    // 2. Do one thing: look for a place for them to stand
    const missing = needed.filter(([room, spot]) => !room.spots[spot]).map(([, spot]) => spot)

    // 3. Check: there always is one
    expect(missing).toEqual([])
  })

  it('has somewhere for everybody in a scene to stand', () => {
    // 1. Set up: every scene that plays as you walk in somewhere, and who is in it
    const staged = scenes.filter(({ rooms: where, cast }) => where && cast?.length)

    // 2. Do one thing: look for a room with a spot for each of them
    const missing = staged.flatMap(({ id, rooms: where, cast }) => cast!
      .map((_, index) => index === 0 ? `scene-${id}` : `scene-${id}-${index + 1}`)
      .filter(spot => !where!.some(room => rooms[room].spots[spot])))

    // 3. Check: nobody is left out
    expect(missing).toEqual([])
  })

  it('can always be walked to the next thing to mend, in the order the village opens up', () => {
    // 1. Set up: mend everything one at a time, as soon as it can be, buying each place as it is needed
    let save = saveWith({ hasTicket: true })
    const stuck: string[] = []
    const left = new Set(village.parts.map(({ id }) => id))
    const roomOf = (id: string) => everyRoom.find(room => room.things.some(({ use }) => use.kind === 'part' && use.part === id))!.id

    // 2. Do one thing: before each one, find a way there from your bed through doors that are open
    while (left.size > 0) {
      const next = village.parts.find(part => left.has(part.id) && part.needs.every(id => save.fitted[id]) && canGo(save, part.askAt ?? part.area))
      if (!next)
        break
      if (!isConnected(next.place ? { ...save, place: next.place } : save, 'bedroom', roomOf(next.id)))
        stuck.push(next.id)
      left.delete(next.id)
      save = { ...save, fitted: { ...save.fitted, ...fitted(next.id) }, open: next.opens ? [...save.open, next.opens] : save.open, place: next.place ?? save.place }
    }

    // 3. Check: there was always a way, and in the end nothing is left
    expect(stuck).toEqual([])
    expect([...left]).toEqual([])
  })

  it('never stands two people on one spot, or loses anybody, at any hour of any day of the week', () => {
    // 1. Set up: a week in each of the three villages, hour by hour
    const hours = Object.values(moments).flatMap(save => Array.from({ length: 7 * 18 }, (_, hour): Save => ({ ...save, day: save.day + Math.floor(hour / 18), minute: 420 + (hour % 18) * 60 })))

    // 2. Do one thing: see where everybody is
    const clashes = new Set<string>()
    const counts = new Set<number>()
    for (const save of hours) {
      const all = new Set<Who>()
      for (const room of everyRoom) {
        const people = whoIsIn(village, save, room.id)
        // Somebody wanted in two places at once is in whichever you are in, so they are counted where they matter most.
        for (const { who } of people.filter(({ who }) => whereIs(village, save, who)!.room === room.id))
          all.add(who)
        for (const { who, at } of people) {
          const other = people.find(person => person.who !== who && person.at.x === at.x && person.at.y === at.y)
          if (other)
            clashes.add(`${[who, other.who].sort().join(' and ')} in ${show(room, at)}`)
        }
      }
      counts.add(all.size)
    }

    // 3. Check: nobody shares a spot, and everybody is somewhere, except Ines before there is a train, and whoever lives down the line before the railcar goes there
    expect([...clashes]).toEqual([])
    expect([...counts].sort()).toEqual([18, 20 + villages.flatMap(({ people }) => people).length])
  })
})

/** Whether there is a way from one room to another through doors that are open. */
function isConnected(save: Save, from: RoomId, to: RoomId): boolean {
  const been = new Set<RoomId>([from])
  for (const id of been) {
    for (const door of rooms[id].doors) {
      if (!door.shut?.(save))
        been.add(door.to.room)
    }
  }
  return been.has(to)
}
