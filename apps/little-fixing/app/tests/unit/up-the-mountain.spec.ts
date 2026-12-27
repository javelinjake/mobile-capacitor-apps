import type { Direction, Save } from '@ld/little-fixing-core'
import type { SoundName } from '@/lib/sound'
import { cocoaWords, highSide, isThere, rooms, scenes, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { CLIMBS } from '@/game/cable-car'
import { hear } from '@/game/hearing'
import { CLIMB, DOCK } from '@/world/art/villages/great-wobbling/layout'
import { inTheCar } from '@/world/places/villages/great-wobbling/in-the-car'
import { createLean } from '@/world/places/villages/great-wobbling/leans'
import { goneIn, villageSave } from './down-the-line'
import { gameFrom } from './play'

const platform = rooms['great-wobbling']
const top = rooms['top-station']
const BY_THE_CAR = platform.entrances['off-the-cable-car']!.at
const AT_THE_TOP = top.entrances['off-the-cable-car']!.at
const mended = village.extras.filter(({ set }) => set === 'great-wobbling').map(({ id }) => id)
/** Everything Morwenna has to say in the cable car, said. */
const quiet = ['cable-first', 'cable-strap', 'cable-smooth', 'cable-hum', 'cable-half', 'cable-twins', 'cable-still', 'cable-down', 'cable-birds', 'cable-level', 'cable-lever']

/** Ten in the morning at Great Wobbling, with Morwenna by the cable car, and these of its jobs done. */
function morning(parts: string[] = [], patch: Partial<Save> = {}): Partial<Save> {
  const save = villageSave('great-wobbling', 0, { day: 45, ...patch, seen: [...scenes.map(({ id }) => id).filter(id => !['great-wobbling-mended', 'about-the-top', 'the-view'].includes(id)), ...quiet, ...patch.seen ?? []] })
  return { ...save, fitted: { ...save.fitted, ...goneIn(parts, 43) } }
}
type Options = Parameters<typeof gameFrom>[2]
const fromTheDeck = (patch = morning(), options: Options = {}) => gameFrom(patch, { room: 'great-wobbling', at: BY_THE_CAR, facing: 'down' }, options)
const fromTheTop = (patch = morning(), options: Options = {}) => gameFrom(patch, { room: 'top-station', at: AT_THE_TOP, facing: 'down' }, options)

/** Walks into the cable car, which is up from you at both ends of it. */
function getIn({ session, pass }: ReturnType<typeof gameFrom>) {
  session.hold('test', 'up')
  pass(0.1)
  session.hold('test', null)
}
/** Rides until it stops, doing this about it. How long that took. */
function rideOut({ session, pass }: ReturnType<typeof gameFrom>, steer: () => Direction | null = () => null) {
  let seconds = 0
  for (; session.cableCar.isOn && seconds < 40; seconds += 0.1) {
    session.hold('test', steer())
    pass(0.1)
  }
  session.hold('test', null)
  pass(1)
  return seconds
}

describe('the cable car', () => {
  it('takes you to the top with Morwenna driving, and no time goes by for it', () => {
    // 1. Set up: you on the right deck, by the car
    const game = fromTheDeck()
    const { minute } = game.shown().save

    // 2. Do one thing: walk into it, and wait
    getIn(game)
    game.pass(3)
    const halfWay = inTheCar(game.session.cableCar.trip)!
    const during = game.shown().save.minute
    rideOut(game)

    // 3. Check: both of you went up the mountain in it, by the same clock, and you got out at the top
    expect(halfWay.you.y).toBeLessThan(DOCK.feet - 60)
    expect(Math.abs(halfWay.you.y - halfWay.morwenna!.y)).toBeLessThan(12)
    expect(during - minute).toBeLessThan(1)
    expect([game.shown().room, game.shown().at]).toEqual(['top-station', AT_THE_TOP])
  })

  it('brings you down from the top of the picture, and puts you on the deck', () => {
    // 1. Set up: you at the top
    const game = fromTheTop()

    // 2. Do one thing: get in, and wait
    getIn(game)
    game.pass(0.6)
    const early = inTheCar(game.session.cableCar.trip)!
    rideOut(game)

    // 3. Check: it began up by the hut, and you are beside it again
    expect(early.car.y).toBeLessThan(CLIMB.y * 0.8)
    expect([game.shown().room, game.shown().at, game.session.cableCar.trip]).toEqual(['great-wobbling', BY_THE_CAR, null])
  })

  it('gets there sooner for somebody who steps to the high side, and gets there all the same for somebody who does not', () => {
    // 1. Set up: the same ride, in the same wind, for two people
    const [careful, careless] = [fromTheDeck(), fromTheDeck()]
    getIn(careful)
    getIn(careless)

    // 2. Do one thing: one of them steps to the high side whenever it tips, and the other looks at the view
    const quick = rideOut(careful, () => {
      const { trip } = careful.session.cableCar
      return trip && highSide(trip.ride)
    })
    const slow = rideOut(careless)

    // 3. Check: both are at the top, and one of them was there first
    expect([careful.shown().room, careless.shown().room]).toEqual(['top-station', 'top-station'])
    expect(quick).toBeLessThan(slow - 0.5)
  })

  it('needs no stepping about with Steady hands on, and is no slower for it', () => {
    // 1. Set up: the same ride, in the same wind, with the setting on and off
    const [steady, usual] = [fromTheDeck(morning(), { hasSteadyHands: () => true }), fromTheDeck()]
    getIn(steady)
    getIn(usual)
    steady.pass(3)
    const { goal } = steady.shown()

    // 2. Do one thing: stand still in both of them
    const [quick, slow] = [rideOut(steady), rideOut(usual)]

    // 3. Check: nothing to be done about it, at the top, and there first
    expect(goal).not.toBe('Step to the high side')
    expect(steady.shown().room).toBe('top-station')
    expect(quick + 3).toBeLessThan(slow)
  })

  it('has you step to the side that you tap, wherever it has got to', () => {
    // 1. Set up: some way up the mountain, where the car is further to the right than it was
    const game = fromTheDeck()
    getIn(game)
    game.pass(4)
    const stood = () => game.session.cableCar.trip!.ride.stood
    const middle = Math.round(inTheCar(game.session.cableCar.trip)!.car.x / 16) + BY_THE_CAR.x + 1

    // 2. Do one thing: tap to the right of it, and then twice to the left
    game.session.tap({ x: middle + 3, y: 0 })
    const right = stood()
    game.session.tap({ x: middle - 3, y: 0 })
    game.session.tap({ x: middle - 3, y: 0 })

    // 3. Check: that is where you went. And the tiles it goes by are the ones in the picture
    expect([right, stood()]).toEqual([1, -1])
    expect(CLIMBS * 16).toBe(CLIMB.x)
  })

  it('has you at the top at once with Steady lights on, after whatever Morwenna has to say', () => {
    // 1. Set up: somebody who has asked for nothing to move by itself, and has never been in it
    const patch = morning()
    const game = fromTheDeck({ ...patch, seen: patch.seen!.filter(id => id !== 'cable-first') }, { isCalm: () => true })

    // 2. Do one thing: walk into it, and hear about it
    getIn(game)
    const heard = game.listen()
    const { trip } = game.session.cableCar
    game.pass(1)

    // 3. Check: there was no ride to see, and you are there
    expect(heard.length).toBeGreaterThan(0)
    expect(trip).toBeNull()
    expect([game.shown().room, game.shown().at]).toEqual(['top-station', AT_THE_TOP])
  })

  it.each([false, true])('does not take you straight back because you are still holding up as you get off (Steady lights: %s)', (isCalm) => {
    // 1. Set up: you on the deck, by a car that is up from you at both ends
    const game = fromTheDeck(morning(), { isCalm: () => isCalm })

    // 2. Do one thing: hold up for half a minute, then let go of it and press it again
    game.session.hold('test', 'up')
    game.pass(30)
    const after = game.shown().room
    game.session.hold('test', null)
    game.pass(0.1)
    game.session.hold('test', 'up')
    game.pass(15)

    // 3. Check: you are at the top until you ask again, and then you are not
    expect([after, game.shown().room]).toEqual(['top-station', 'great-wobbling'])
  })

  it('does not bring you straight back for tapping it a few times over with Steady lights on', () => {
    // 1. Set up: on the deck, with no ride to wait for, so the car at the top is under your thumb almost at once
    const game = fromTheDeck(morning(), { isCalm: () => true })
    const carHere = () => rooms[game.shown().room].doors.find(({ rides }) => rides)!.at[0]!

    // 2. Do one thing: tap it eight times in under a second, wherever you have got to
    for (let tap = 0; tap < 8; tap++) {
      game.session.tap(carHere())
      game.pass(0.1)
    }
    game.pass(3)

    // 3. Check: you are at the top, and one more tap a moment later is a way down
    const after = game.shown().room
    game.session.tap(carHere())
    game.pass(3)
    expect([after, game.shown().room]).toEqual(['top-station', 'great-wobbling'])
  })

  it('keeps the mountain still while you go from side to side in the car', () => {
    // 1. Set up: two people the same way up in the same wind, one of them on the left and one on the right
    const both = [fromTheDeck(), fromTheDeck()]
    both.forEach((game) => {
      getIn(game)
      game.pass(1)
    })

    // 2. Do one thing: each steps to a side
    const [left, right] = both.map(({ session, pass }, index) => {
      session.hold('test', index ? 'right' : 'left')
      pass(0.3)
      return { ...inTheCar(session.cableCar.trip)!, up: session.cableCar.trip!.ride.along }
    })

    // 3. Check: they are far apart, and what the picture keeps in the middle is not, for all that one goes a little quicker
    expect(right!.you.x - left!.you.x).toBeGreaterThan(20)
    expect(Math.abs(right!.middle.x - left!.middle.x)).toBeLessThanOrEqual(1)
  })

  it('never leaves you in mid air if the game is put away half way', () => {
    // 1. Set up: half way up, and half way down
    const both = [fromTheDeck(), fromTheTop()]
    both.forEach((game) => {
      getIn(game)
      game.pass(3)
    })

    // 2. Do one thing: keep both games as they are
    const kept = both.map(({ session }) => session.kept().here)

    // 3. Check: each is kept with you standing by the car on the deck
    expect(kept.map(({ room, at }) => [room, at])).toEqual([['great-wobbling', BY_THE_CAR], ['great-wobbling', BY_THE_CAR]])
  })

  it('will not let you walk about in the air, or press anything there', () => {
    // 1. Set up: half way
    const game = fromTheDeck()
    getIn(game)
    game.pass(3)

    // 2. Do one thing: hold a direction, and press A
    game.session.hold('test', 'down')
    game.session.pressA()
    game.pass(0.5)
    game.session.hold('test', null)

    // 3. Check: you are still in it, and nothing was said
    expect([game.session.cableCar.isOn, game.shown().at, game.shown().line, game.shown().hint]).toEqual([true, BY_THE_CAR, null, null])
  })

  it('does nothing for an A in mid air, even when somebody has walked up to where the car was', () => {
    // 1. Set up: on the way up. As far as the map knows you are still on the deck, and Morwenna has stopped right in front of you
    const game = fromTheDeck()
    getIn(game)
    game.pass(3)
    const { cableCar, walker, actors, save } = game.session
    walker.face('down')
    actors.find(({ who }) => who === 'Morwenna')!.at = { x: BY_THE_CAR.x, y: BY_THE_CAR.y + 1 }
    const { along } = cableCar.trip!.ride

    // 2. Do one thing: press A
    const did = game.session.pressA()
    const { line, page } = game.shown()
    game.pass(0.5)

    // 3. Check: the press went nowhere. Nobody spoke, no page opened, nothing was noted, and the car went on up
    expect([did, line, page, cableCar.isOn]).toEqual([true, null, null, true])
    expect(game.session.save.seen).toEqual(save.seen)
    expect(cableCar.trip!.ride.along).toBeGreaterThan(along)
  })

  it('tells you what became of the cocoa for a few seconds once you are out, and never makes you press anything for it', () => {
    // 1. Set up: a level ride and a careless one, and one with a strap to hold
    const all = [fromTheDeck(), fromTheDeck(), fromTheDeck(morning(['cable-car-strap']))]

    // 2. Do one thing: go up in each, and read the line at the top, and again six seconds later
    const read = all.map((game, index) => {
      getIn(game)
      rideOut(game, () => {
        const { trip } = game.session.cableCar
        return index === 0 && trip ? highSide(trip.ride) : null
      })
      const { goal, line } = game.shown()
      game.pass(6)
      return { goal, line, after: game.shown().goal }
    })

    // 3. Check: full for the one, spilled for the other, nothing for the third, and then it is back to what it was
    expect(cocoaWords.full).toContain(read[0]!.goal)
    expect(cocoaWords.drops).toContain(read[1]!.goal)
    expect(Object.values(cocoaWords).flat()).not.toContain(read[2]!.goal)
    expect(read.map(({ line }) => line)).toEqual([null, null, null])
    expect(read.filter(({ after }) => Object.values(cocoaWords).flat().includes(after))).toEqual([])
  })

  it('says which side is the high one, for somebody who cannot see it, until there is a strap', () => {
    // 1. Set up: a ride without the strap, and one with it
    const said = [[], ['cable-car-strap']].map((parts) => {
      const game = fromTheDeck(morning(parts))
      getIn(game)

      // 2. Do one thing: go up, and listen to what there is to say about where you are
      const heard = new Set<string>()
      rideOut(game, () => {
        heard.add(game.shown().around)
        return null
      })
      return [...heard].filter(words => /high side/.test(words)).length
    })

    // 3. Check: it was told you the once, and there was nothing to tell the other time
    expect(said[0]).toBeGreaterThan(0)
    expect(said[1]).toBe(0)
  })

  it('has what to do on the line at the bottom for as long as there is something to do', () => {
    // 1. Set up: the first car, and one with a strap to hold
    const both = [fromTheDeck(), fromTheDeck(morning(['cable-car-strap']))]

    // 2. Do one thing: get in, and read the line half way and at the top
    const lines = both.map((game) => {
      getIn(game)
      game.pass(3)
      const halfWay = game.shown().goal
      rideOut(game)
      return [halfWay, game.shown().goal].map(words => words === 'Step to the high side')
    })

    // 3. Check: it says so in the car, and stops when you get out. With a strap it never does
    expect(lines).toEqual([[true, false], [false, false]])
  })

  it('goes by a lever when Morwenna is not there', () => {
    // 1. Set up: late in the evening, when Morwenna has gone in
    const game = fromTheDeck(morning([], { minute: 21 * 60 + 30 }))

    // 2. Do one thing: get in
    getIn(game)
    game.pass(3)
    const { morwenna } = inTheCar(game.session.cableCar.trip)!
    rideOut(game)

    // 3. Check: nobody drove, and it went
    expect(morwenna).toBeNull()
    expect(game.shown().room).toBe('top-station')
  })
})

describe('post by cable car', () => {
  it('rings its bell when it gets to your garden, if you are there to hear it', () => {
    // 1. Set up: a parcel due at seven, and you at home for it, and up the mountain
    const parcel = { id: 'van-1', day: 45, minute: 19 * 60, spools: { PLA: 3 as const } }
    const patch = morning([], { minute: 19 * 60 - 2, deliveries: [parcel], rewards: ['cable-post'] })
    const games = [gameFrom(patch, { room: 'garden', at: { x: 13, y: 9 }, facing: 'down' }), fromTheDeck(patch)]

    // 2. Do one thing: wait until just after seven, listening
    const played = games.map(({ session, pass, listen }) => {
      const heard: SoundName[] = []
      hear(session, { setPlace: () => {}, setHum: () => {}, speak: () => {}, playEnding: () => {}, play: name => heard.push(name) })
      listen()
      pass(3)
      return heard.filter(name => name === 'basket' || name === 'van')
    })

    // 3. Check: one bell at home and no van, and nothing from a mountain away
    expect(played).toEqual([['basket'], []])
  })
})

describe('a village that leans', () => {
  it('goes over to your side with a creak, and brings your bench with it', () => {
    // 1. Set up: you on the middle deck, near the bridge to the right one, and something listening
    const { session, pass, shown } = gameFrom(morning(), { room: 'great-wobbling', at: { x: 27, y: 11 }, facing: 'right' })
    pass(0.1)
    const played: SoundName[] = []
    hear(session, { setPlace: () => {}, setHum: () => {}, speak: () => {}, playEnding: () => {}, play: name => played.push(name) })
    const before = shown().save.leans
    const isBenchAt = (x: number) => platform.things.some(thing => thing.use.kind === 'bench' && isThere(session.save, thing) && thing.at.some(tile => tile.x === x))
    const wasThere = [isBenchAt(22), isBenchAt(35)]

    // 2. Do one thing: walk over the bridge
    session.hold('test', 'right')
    pass(1.6)
    session.hold('test', null)
    pass(0.3)

    // 3. Check: it was level, and now it is not, and the bench has gone from one deck to the other
    expect([before, shown().save.leans]).toEqual(['level', 'right'])
    expect(played.filter(name => name === 'leaning')).toHaveLength(1)
    expect([wasThere, [isBenchAt(22), isBenchAt(35)]]).toEqual([[true, false], [false, true]])
  })

  it('is as still as a table once the braces are in, whichever side you are on', () => {
    // 1. Set up: everything mended, and you on the left deck
    const { session, pass, shown } = gameFrom(morning(mended, { seen: ['great-wobbling-mended', 'the-view', 'about-the-top'] }), { room: 'great-wobbling', at: { x: 5, y: 11 }, facing: 'right' })

    // 2. Do one thing: walk about there
    session.hold('test', 'right')
    pass(0.8)
    session.hold('test', null)

    // 3. Check: it is level
    expect(shown().save.leans).toBe('level')
  })

  it('goes a bit too far, comes back and settles, or is just there with Steady lights on', () => {
    // 1. Set up: a village that is level, and somebody who has just got to the right of it
    const now = { ...gameFrom(morning(), { room: 'great-wobbling', at: { x: 22, y: 11 }, facing: 'right' }).session.save, leans: 'right' as const }
    const [moving, still] = [createLean(), createLean()]

    // 2. Do one thing: look at it for five seconds, and once with nothing allowed to move
    const seen = Array.from({ length: 300 }, () => moving(now, 1 / 60))
    const calm = still(now, Number.POSITIVE_INFINITY)

    // 3. Check: it set off gently, went past, and stopped where it should. The other was there
    expect(seen[0]).toBeLessThan(0.05)
    expect(Math.max(...seen)).toBeGreaterThan(1.05)
    expect(seen.at(-1)).toBe(1)
    expect(calm).toBe(1)
  })
})
