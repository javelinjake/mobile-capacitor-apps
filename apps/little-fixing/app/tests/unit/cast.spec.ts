import type { Tile } from '@ld/little-fixing-core'
import { isFree, rooms, scenes, village, waysFrom } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { createCast } from '@/game/cast'
import { newGame } from '@/game/store'
import { mendedBut } from './play'

const { save } = newGame(1)
const { at: byTheBed } = rooms.bedroom.spots.bex!
const away: Tile = { x: 9, y: 9 }
/** The gate is mended, so Bex has no reason to be upstairs. */
const mended = { ...save, open: ['home', 'street'] as (typeof save)['open'], seen: ['first-morning'], fitted: { 'gate-handle': { day: 1, plastic: 'ASA' as const, pieces: 1 } } }

function upstairs() {
  const cast = createCast(village)
  cast.enter('bedroom', save, away, [])
  const pass = (seconds: number, you = away) => {
    for (let frame = 0; frame < seconds * 60; frame++)
      cast.advance(1 / 60, you)
  }
  return { cast, pass }
}

describe('somebody in the room with you', () => {
  it('walks out by the door when they are wanted somewhere else', () => {
    // 1. Set up: Bex in your bedroom
    const { cast, pass } = upstairs()
    expect(cast.standing).toEqual([expect.objectContaining({ who: 'Bex', at: byTheBed })])

    // 2. Do one thing: mend the gate, and give her ten seconds
    cast.send(mended, away)
    pass(10)

    // 3. Check: she has gone
    expect(cast.people).toEqual([])
  })

  it('is never in your way while they are walking, and waits if you tap them', () => {
    // 1. Set up: Bex on her way out
    const { cast, pass } = upstairs()
    cast.send(mended, away)
    pass(0.5)
    const walking = cast.standing.length

    // 2. Do one thing: head over to talk to her
    cast.waitFor('Bex')
    pass(1)
    const { at } = cast.people[0]!
    cast.send(mended, away)
    pass(1)

    // 3. Check: not in the way at first, and then standing still for you
    expect(walking).toBe(0)
    expect([cast.people[0]!.at, cast.standing.length]).toEqual([at, 1])
  })

  it('goes round you when you stop in front of them', () => {
    // 1. Set up: Bex on her way out, and you on the very next tile she wants
    const { cast, pass } = upstairs()
    cast.send(mended, away)
    const [bex] = cast.actors
    const inFront = bex!.path[0]!
    pass(1, inFront)
    const stopped = bex!.at

    // 2. Do one thing: let a village minute go by, and give her ten seconds
    cast.send(mended, inFront)
    pass(10, inFront)

    // 3. Check: she had stopped, and then got out all the same
    expect(stopped).toEqual(byTheBed)
    expect(cast.people).toEqual([])
  })
})

describe('somebody on their way out by the door you are standing at', () => {
  it('lets you go first, and does not set out for another one', () => {
    // 1. Set up: the lighthouse door just mended by you, and Bex beside you, wanted at the top of it
    const open = { ...save, day: 24, minute: 14 * 60, hasTicket: true, open: village.areas.map(({ id }) => id), fitted: mendedBut('lens-gear'), seen: scenes.map(({ id }) => id).filter(id => id !== 'the-dark-lens') }
    const { at: beside, facing } = rooms.harbour.spots['by-lighthouse-door-handle']!
    const { at: door } = rooms.harbour.entrances['from-lighthouse']!
    const cast = createCast(village)
    cast.enter('harbour', open, door, [], [{ who: 'Bex', at: beside, facing }])
    const wait = (you: Tile) => {
      cast.send(open, you)
      for (let frame = 0; frame < 120; frame++)
        cast.advance(1 / 60, you)
      return cast.people.find(({ who }) => who === 'Bex')?.at
    }
    const whileYouStandThere = wait(door)

    // 2. Do one thing: step out of the way
    const after = wait({ x: door.x, y: door.y + 1 })

    // 3. Check: she had not moved, and then she went in
    expect(whileYouStandThere).toEqual(beside)
    expect(after).toBeUndefined()
  })
})

describe('somebody whose own place you are standing in', () => {
  it.each([['arcade', 'change', 'Mr Cole'], ['pier', 'organ', 'Olwen']] as const)('stands beside you, and never in the only way out: %s, %s', (room, spot, who) => {
    // 1. Set up: a game kept with you in the corner where they belong, on an evening when they would be there
    const evening = { ...save, day: 30, minute: 20 * 60, hasTicket: true, open: village.areas.map(({ id }) => id), fitted: mendedBut(), seen: scenes.map(({ id }) => id) }
    const you = rooms[room].spots[spot]!.at
    const cast = createCast(village)

    // 2. Do one thing: open it again
    cast.enter(room, evening, you, [])
    const ways = waysFrom(rooms[room], tile => isFree(rooms[room], evening, tile, cast.people), you)

    // 3. Check: they are there, and you can still walk out
    expect(cast.people.map(person => person.who)).toContain(who)
    expect(Object.values(rooms[room].entrances).filter(({ at }) => ways.to(at) === null)).toEqual([])
  })
})

describe('somebody arriving while you are there', () => {
  /** The station at two in the afternoon, on a day the train runs, with the works open or not. */
  function atTwo(hasWorks: boolean) {
    const fitted = Object.fromEntries(['gate-handle', 'vent-clips', 'station-clock-hand', 'ticket-machine-gear', ...(hasWorks ? ['works-door-crank'] : [])].map(id => [id, { day: 1, plastic: 'ASA' as const, pieces: 1 }]))
    const open = ['home', 'street', 'allotments', 'station', ...(hasWorks ? ['works'] : [])] as (typeof save)['open']
    return { ...save, day: 9, minute: 14 * 60, hasTicket: true, open, fitted }
  }

  it.each([[false, 'from-allotments'], [true, 'from-works']])('comes in by a door that is open (works open: %s)', (hasWorks, entrance) => {
    // 1. Set up: standing on the platform by the works, just before anybody comes
    const you: Tile = { x: 38, y: 9 }
    const later = atTwo(hasWorks)
    const cast = createCast(village)
    cast.enter('station', { ...later, minute: 8 * 60 }, you, [])
    const before = cast.people.map(({ who }) => who)

    // 2. Do one thing: let two o'clock come
    cast.send(later, you)
    const [came] = cast.people.filter(({ who }) => !before.includes(who))

    // 3. Check: whoever it is has just come through that door
    expect(came?.at).toEqual(rooms.station.entrances[entrance]!.at)
  })
})

describe('somebody you have only just left in the last room', () => {
  const { at: doorway } = rooms.kitchen.entrances['from-bedroom']!
  /** You mend the gate, and Bex belongs in the kitchen from then on. She is still by your bed when you go down. */
  function downTheStairs() {
    const cast = createCast(village)
    cast.enter('bedroom', save, away, [])
    cast.enter('kitchen', mended, doorway, [], [], true)
    const wait = (seconds: number, you: Tile) => {
      for (let half = 0; half < seconds * 2; half++) {
        cast.send(mended, you)
        for (let frame = 0; frame < 30; frame++)
          cast.advance(1 / 60, you)
      }
    }
    const bex = () => cast.people.find(({ who }) => who === 'Bex')?.at
    return { cast, wait, bex }
  }

  it('is not there before you, and walks in by the same door once they have had time to', () => {
    // 1. Set up: straight down the stairs, and out of the way of them
    const { cast, wait, bex } = downTheStairs()
    const atFirst = [bex(), cast.isComing('Bex')]
    const steps: (Tile | undefined)[] = []

    // 2. Do one thing: wait, a little at a time
    for (let half = 0; half < 24; half++) {
      wait(0.5, { x: 9, y: 5 })
      steps.push(bex())
    }

    // 3. Check: nobody at first, then in at the foot of the stairs, and then by the kettle
    const seen = steps.filter(at => at !== undefined)
    expect(atFirst).toEqual([undefined, true])
    expect(steps[0]).toBeUndefined()
    expect(Math.abs(seen[0]!.x - doorway.x) + Math.abs(seen[0]!.y - doorway.y)).toBeLessThanOrEqual(2)
    expect(seen.at(-1)).toEqual(rooms.kitchen.spots.kettle!.at)
    expect(cast.isComing('Bex')).toBe(false)
  })

  it('still gets in when you have stopped in the doorway', () => {
    // 1. Set up: straight down the stairs
    const { wait, bex } = downTheStairs()

    // 2. Do one thing: stay where you are for as long as it takes them
    wait(12, doorway)

    // 3. Check: they got past you
    expect(bex()).toEqual(rooms.kitchen.spots.kettle!.at)
  })

  it('is where you left them if you turn straight round', () => {
    // 1. Set up: down the stairs, before Bex has moved
    const { cast } = downTheStairs()

    // 2. Do one thing: go straight back up, on a morning when Bex has no reason to go down
    cast.enter('bedroom', save, rooms.bedroom.entrances['from-kitchen']!.at, [], [], true)

    // 3. Check: still by the bed
    expect(cast.people).toEqual([expect.objectContaining({ who: 'Bex', at: byTheBed })])
  })

  it('is already there when you have been long enough, or came by tram or in the night', () => {
    // 1. Set up: you leave Bex by your bed
    const slowly = createCast(village)
    const overnight = createCast(village)
    for (const cast of [slowly, overnight])
      cast.enter('bedroom', save, away, [])

    // 2. Do one thing: come to the kitchen through the garden after a minute, and in the other game not on foot at all
    slowly.enter('garden', save, rooms.garden.entrances['from-kitchen']!.at, [], [], true)
    for (let second = 0; second < 60; second++)
      slowly.advance(1, away)
    slowly.enter('kitchen', mended, doorway, [], [], true)
    overnight.enter('kitchen', mended, doorway, [])

    // 3. Check: by the kettle both times
    const places = [slowly, overnight].map(cast => cast.people.find(({ who }) => who === 'Bex')?.at)
    expect(places).toEqual([rooms.kitchen.spots.kettle!.at, rooms.kitchen.spots.kettle!.at])
  })
})

describe('people going up the lighthouse with you', () => {
  it('follow you in a line, each into the tile the one in front has left', () => {
    // 1. Set up: through the lighthouse door, with a piece of the lens gear each for Bex and Len to help with
    const cast = createCast(village)
    const { at } = rooms.lighthouse.entrances['from-harbour']!
    cast.enter('lighthouse', { ...mended, day: 40 }, at, ['Bex', 'Len'])
    const step = (from: Tile, to: Tile) => {
      cast.follow(from)
      for (let frame = 0; frame < 60; frame++)
        cast.advance(1 / 60, to)
    }

    // 2. Do one thing: walk four tiles along
    for (let along = 0; along < 4; along++)
      step({ x: at.x + along, y: at.y }, { x: at.x + along + 1, y: at.y })

    // 3. Check: Bex is one behind you, and Len is one behind her
    const where = (who: string) => cast.actors.find(actor => actor.who === who)?.at
    expect([where('Bex'), where('Len')]).toEqual([{ x: at.x + 3, y: at.y }, { x: at.x + 2, y: at.y }])
  })
})
