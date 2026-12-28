import type { Ride } from '../src/play/cable-car'
import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { beside, isFree, isThere, ownTiles } from '../src/places/looking'
import { rooms } from '../src/places/rooms'
import { cocoaLeft, cocoaSaid, gettingOn, goesSmoothly, gotOff, hasStrap, highSide, rode, setOff, shifted, wasLevel } from '../src/play/cable-car'
import { sceneIn } from '../src/play/scenes'
import { isStandingStill, leanOf, leansWith } from '../src/rules/leaning'
import { village } from '../src/rules/village'
import { arriving, partsOf, villageCalled } from '../src/rules/villages'
import { waysFrom } from '../src/rules/walk'
import { LONGEST_LINE } from '../src/story/types'
import { villageStories } from '../src/story/villages'
import { afterwards, chatter, nobodyDriving } from '../src/story/villages/great-wobbling/cable-car'
import { cocoaWords } from '../src/story/villages/great-wobbling/cocoa'
import { everywhere, fitted, LONGEST_AT_THE_BOTTOM, questsOver, saveWith } from './save-with'

const WOBBLING = villageCalled('great-wobbling')
const platform = rooms['great-wobbling']
const HEARD = ['railcar-out', arriving('great-wobbling')]

/** A morning up there, with everything at home done and these of theirs in. */
function there(parts: string[] = [], changes: Partial<Save> = {}): Save {
  return saveWith({ day: 60, minute: 10 * 60, open: everywhere, hasTicket: true, place: 'works-1', quests: questsOver, fitted: fitted(...village.parts.map(({ id }) => id), ...parts), seen: HEARD, ...changes })
}

type Balance = (ride: Ride) => 'left' | 'right' | null

/** All the way, a sixtieth of a second at a time, stepping wherever this says. */
function wholeWay(start: Ride, balance: Balance = () => null): Ride {
  let ride = start
  while (ride.along < 1 && ride.since < 60) {
    const step = balance(ride)
    ride = rode(step ? shifted(ride, step) : ride, 1 / 60)
  }
  return ride
}

/** Goes and stands on the high side, and in the middle again once it has come level. */
const stepsUp: Balance = (ride) => {
  const wind = ride.gusts[Math.floor(ride.since / 1.7) % ride.gusts.length]!
  return ride.stood === -wind ? null : wind > 0 ? 'left' : 'right'
}
const isWrongEveryTime: Balance = ride => ({ left: 'right', right: 'left' } as const)[stepsUp(ride) ?? 'left']

describe('the lean', () => {
  it('goes to whichever deck you are on, and is the very same save until you change decks', () => {
    // 1. Set up: a morning on the platform, and a walk from the railcar to the cable car and half way back
    const walk = [2, 13, 14, 21, 29, 30, 40, 20]

    // 2. Do one thing: walk it, a tile at a time
    const saves = walk.reduce<Save[]>((all, x) => [...all, leansWith(all.at(-1)!, 'great-wobbling', { x, y: 11 })], [there()]).slice(1)

    // 3. Check: left, level, right and level again, and nothing is saved again for a step along one deck
    expect(saves.map(leanOf)).toEqual(['left', 'left', 'level', 'level', 'level', 'right', 'right', 'level'])
    expect(saves[1]).toBe(saves[0])
    expect(saves[4]).toBe(saves[2])
  })

  it('goes on indoors, and not at all on the top of the mountain, or anywhere else in the game', () => {
    // 1. Set up: a village that is leaning left
    const save = there([], { leans: 'left' })

    // 2. Do one thing: stand on the far right of the café, the top station, and every room that is not theirs
    const cafe = leansWith(save, 'spirit-level', { x: 14, y: 4 })
    const others = Object.values(rooms).filter(({ id }) => id === 'top-station' || !WOBBLING.rooms.includes(id)).map(({ id, width }) => leansWith(save, id, { x: width - 1, y: 4 }))

    // 3. Check: the café tips, and nowhere else does
    expect(leanOf(cafe)).toBe('right')
    expect(others.every(after => after === save)).toBe(true)
  })

  it('brings your workbench to whichever deck you are on, and there is only ever one of it', () => {
    // 1. Set up: the village leaning each way
    const saves = (['left', 'level', 'right'] as const).map(leans => there([], { leans }))

    // 2. Do one thing: look for the bench, and for a way to it from somewhere on that deck
    const benches = saves.map(save => platform.things.filter(thing => thing.use.kind === 'bench' && isThere(save, thing)))
    const near = [6, 21, 35].map((x, index) => beside(waysFrom(platform, tile => isFree(platform, saves[index]!, tile, []), { x, y: 14 }), ownTiles(platform, saves[index]!, benches[index]![0]!))?.path.length)

    // 3. Check: one each time, a step or two away
    expect(benches.map(({ length }) => length)).toEqual([1, 1, 1])
    expect(near.every(steps => steps !== undefined && steps <= 2)).toBe(true)
  })

  it('stops for good once the braces are in: with everybody there, or by the next morning', () => {
    // 1. Set up: the braces in today, in yesterday, and in today with the last scene over
    const braces = { 'stilt-braces': { day: 60, plastic: 'Nylon' as const, pieces: 1 } }
    const today = there([], { leans: 'right' })
    const saves = [today, { ...today, fitted: { ...today.fitted, ...braces } }, { ...today, day: 61, fitted: { ...today.fitted, ...braces } }, { ...today, fitted: { ...today.fitted, ...braces }, seen: [...HEARD, 'great-wobbling-mended'] }]

    // 2. Do one thing: see which way it leans, and walk to the left deck
    const now = saves.map(save => [isStandingStill(save), leanOf(save), leanOf(leansWith(save, 'great-wobbling', { x: 3, y: 9 }))])

    // 3. Check: it goes on leaning until then, and after that nothing tips it
    expect(now).toEqual([[false, 'right', 'left'], [false, 'right', 'left'], [true, 'level', 'level'], [true, 'level', 'level']])
  })
})

describe('the cable car', () => {
  it('always gets there, whatever you do in it, and stepping to the high side gets you there sooner', () => {
    // 1. Set up: twenty first rides, in twenty winds
    const rides = Array.from({ length: 20 }, (_, seed) => setOff(there([], { seed }), 'up'))

    // 2. Do one thing: ride each of them standing still, stepping up, and getting it wrong every time
    const [still, good, wrong] = ([() => null, stepsUp, isWrongEveryTime] as Balance[]).map(balance => rides.map(ride => wholeWay(ride, balance)))

    // 3. Check: every one gets there inside thirteen seconds, and the good ones in about half that
    expect([...still!, ...good!, ...wrong!].every(({ along, since }) => along === 1 && since < 13)).toBe(true)
    expect(good!.every(({ since }, index) => since < 6.8 && since < still![index]!.since * 0.75)).toBe(true)
    expect([good!.every(wasLevel), wrong!.some(wasLevel)]).toEqual([true, false])
  })

  it('gets the cocoa on the rail there full for a level ride, and spills it a bit at a time for any other, and says which', () => {
    // 1. Set up: twenty first rides without the strap, and one with it
    const saves = Array.from({ length: 20 }, (_, seed) => there([], { seed }))
    const strapped = there(['cable-car-strap'])

    // 2. Do one thing: ride each of them level, and each of them standing still, watching the cup
    const [level, still] = [stepsUp, () => null].map(balance => saves.map(save => wholeWay(setOff(save, 'up'), balance as Balance)))
    const cups: string[] = []
    for (let ride = setOff(saves[0]!, 'up'); ride.along < 1; ride = rode(ride, 0.1))
      cups.push(cocoaLeft(ride))

    // 3. Check: full, or next to none, going down in between and never up. You are told what came of it, unless there is a strap
    expect(new Set(level!.map(cocoaLeft))).toEqual(new Set(['full']))
    expect(new Set(still!.map(cocoaLeft))).toEqual(new Set(['drops']))
    expect([...new Set(cups)]).toEqual(['full', 'half', 'drops'])
    expect(saves.every((save, index) => cocoaWords.full.includes(cocoaSaid(save, level![index]!)!) && cocoaWords.drops.includes(cocoaSaid(save, still![index]!)!))).toBe(true)
    expect(cocoaSaid(strapped, wholeWay(setOff(strapped, 'up')))).toBeNull()
    expect(Object.values(cocoaWords).flat().filter(words => words.length > LONGEST_AT_THE_BOTTOM)).toEqual([])
  })

  it('comes level when you step to the side it calls the high one, and worse the other way', () => {
    // 1. Set up: a car that has been blown over to the left, and one to the right
    const blown = ([-1, 1] as const).map(gust => rode({ ...setOff(there(), 'up'), gusts: [gust] }, 1))

    // 2. Do one thing: step to the high side of each, and to the other side of each
    const step = (ride: Ride, to: 'left' | 'right') => Math.abs(rode(shifted(ride, to), 1).tilt)
    const [up, down] = [blown.map(ride => step(ride, highSide(ride)!)), blown.map(ride => step(ride, highSide(ride) === 'left' ? 'right' : 'left'))]

    // 3. Check: the high one is the one away from where it was blown, and it is level for that and right over for the other
    expect(blown.map(highSide)).toEqual(['right', 'left'])
    expect([up.every(tilt => tilt < 0.3), down.every(tilt => tilt === 1)]).toEqual([true, true])
  })

  it('needs nothing from you once there is a strap to hold, and does not stop half way with a good gear', () => {
    // 1. Set up: a ride with nothing mended, one with the strap, and one with the gear as well
    const saves = [there(), there(['cable-car-strap']), there(['cable-car-strap', 'cable-car'])]

    // 2. Do one thing: ride each without lifting a finger
    const rides = saves.map(save => wholeWay(setOff(save, 'up')))

    // 3. Check: each is quicker than the last, and with the strap it is level, and never asks you to step anywhere
    expect(saves.map(save => [hasStrap(save), goesSmoothly(save)])).toEqual([[false, false], [true, false], [true, true]])
    expect(rides[0]!.since).toBeGreaterThan(rides[1]!.since)
    expect(rides[1]!.since).toBeGreaterThan(rides[2]!.since)
    expect([rides[1]!, rides[2]!].map(highSide)).toEqual([null, null])
    expect(rides.map(wasLevel)).toEqual([false, true, true])
  })

  it('has room for a step to either side and no further', () => {
    // 1. Set up: the start of a ride, in the middle of the car
    const ride = setOff(there(), 'down')

    // 2. Do one thing: step left three times
    const once = shifted(ride, 'left')
    const again = shifted(shifted(once, 'left'), 'left')

    // 3. Check: one step takes you there, and the others change nothing
    expect([ride.stood, once.stood]).toEqual([0, -1])
    expect(again).toBe(once)
  })

  it('says how it works on the first ride, everything else once, and then only hums', () => {
    // 1. Set up: your first morning, with Morwenna at the car
    let save = there()
    const said: string[] = []

    // 2. Do one thing: go up and down twelve times
    for (let trip = 0; trip < 24; trip++) {
      const { save: after, says } = gettingOn(village, save, trip % 2 ? 'down' : 'up')
      said.push(...says.map(({ words }) => words))
      save = after
    }

    // 3. Check: the high side comes first, nothing comes twice, and it all fits in the box
    expect(said.slice(0, 2).join(' ')).toContain('step to the high side')
    expect(new Set(said).size).toBe(said.length)
    expect([...chatter, afterwards, nobodyDriving].flatMap(({ says }) => says).filter(({ words }) => words.length > LONGEST_LINE)).toEqual([])
  })

  it('takes you by yourself when Morwenna is at lunch, by a lever with a note on it', () => {
    // 1. Set up: one o’clock, when there is nobody by the car
    const save = there([], { minute: 13 * 60 })

    // 2. Do one thing: get on, twice
    const first = gettingOn(village, save, 'up')
    const second = gettingOn(village, first.save, 'up')

    // 3. Check: the note is read once, and nobody says anything
    expect(first.says).toEqual(nobodyDriving.says)
    expect(second.says).toEqual([])
    expect(second.save).toBe(first.save)
  })

  it('has Morwenna notice a level ride, once, and only while there is no strap to do it for you', () => {
    // 1. Set up: a good ride, one spent standing still, and a good one with the strap
    const save = there()
    const good = wholeWay(setOff(save, 'up'), stepsUp)
    const strapped = there(['cable-car-strap'])

    // 2. Do one thing: get off after each, and after a second good one
    const first = gotOff(village, save, good)
    const quiet = [gotOff(village, first.save, good), gotOff(village, save, wholeWay(setOff(save, 'up'), isWrongEveryTime)), gotOff(village, strapped, wholeWay(setOff(strapped, 'up')))]

    // 3. Check: it is said the once
    expect(first.says).toEqual(afterwards.says)
    expect(quiet.map(({ says }) => says)).toEqual([[], [], []])
  })
})

describe('the view', () => {
  it('has Stan and Dot at the top the moment there is a clamp, a strap and a latch, and not before', () => {
    // 1. Set up: the six, then two of the three, then the latch as well
    const saves = [WOBBLING.side.slice(0, 2), WOBBLING.side].map(side => there([...WOBBLING.jobs, ...side], { seen: [...HEARD, 'about-the-top'] }))

    // 2. Do one thing: see what is about to happen up there
    const due = saves.map(save => sceneIn(village, save, 'top-station'))

    // 3. Check: nothing, and then the three of them, with a line at the bottom so you cannot miss it
    expect(due.map(scene => scene?.id ?? null)).toEqual([null, 'the-view'])
    expect([due[1]!.cast, due[1]!.leads !== undefined]).toEqual([['Stan', 'Dot', 'Morwenna'], true])
  })

  it('has each of the twins tell you that it is the other one who is nervous, from the first day', () => {
    // 1. Set up: what the two of them say as you get off the railcar
    const { says } = villageStories['great-wobbling'].scenes.find(({ id }) => id === arriving('great-wobbling'))!

    // 2. Do one thing: find who calls whom the nervous one
    const nervous = says.flatMap(({ who, words }) => /(Stan|Dot)’s the nervous one/.exec(words)?.slice(1).map(name => [who, name]) ?? [])

    // 3. Check: each of them says it of the other
    expect(nervous).toEqual([['Stan', 'Dot'], ['Dot', 'Stan']])
  })
})

describe('the last scene', () => {
  it('waits until all eleven are as they should be, and for one that is drooping', () => {
    // 1. Set up: all eleven in, and all eleven with the tap in the wrong plastic
    const done = there(partsOf(WOBBLING), { seen: [...HEARD, 'about-the-top', 'the-view'] })
    const drooping = { ...done, fitted: { ...done.fitted, 'cocoa-tap': { ...done.fitted['cocoa-tap']!, plastic: 'PLA' as const } } }

    // 2. Do one thing: see what is about to happen
    const due = [drooping, done].map(save => sceneIn(village, save, 'great-wobbling')?.opens ?? null)

    // 3. Check: nothing until there is a new one in, and then the last scene
    expect(due).toEqual([null, { kind: 'finale', village: 'great-wobbling' }])
  })
})
