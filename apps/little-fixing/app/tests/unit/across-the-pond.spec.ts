import type { Save } from '@ld/little-fixing-core'
import type { SoundName } from '@/lib/sound'
import type { Moment } from '@/world/places/types'
import { rooms, scenes, sightWords, village, whereIs } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { hear } from '@/game/hearing'
import { FERRY } from '@/world/art/villages/nether-creak/layout'
import { aboard } from '@/world/places/villages/nether-creak/aboard'
import { goingBy } from '@/world/places/villages/nether-creak/goes-by'
import { goneIn, railcarSave } from './down-the-line'
import { gameFrom } from './play'

const creak = rooms['nether-creak']
const HOME = creak.entrances['off-the-ferry-home']!
const MILL = creak.entrances['off-the-ferry-mill']!
const everything = scenes.map(({ id }) => id)
const mended = village.extras.filter(({ set }) => set === 'nether-creak').map(({ id }) => id)
/** Everything Osk has ever said on the way over, said. */
const quiet = ['ferry-first', 'ferry-plank', 'ferry-round', 'ferry-wave', 'ferry-itself', 'ferry-landed', 'ferry-bored', 'ferry-frogs']

/** Ten in the morning at Nether Creak, with Osk on the landing stage, and these of its jobs done. */
function morning(parts: string[] = [], patch: Partial<Save> = {}): Partial<Save> {
  const { fitted, ...rest } = railcarSave(11, { day: 36, ...patch, seen: [...everything.filter(id => !/creak|other-bank|about-a-gate/.test(id)), 'arriving-nether-creak', ...quiet, ...patch.seen ?? []] })
  return { ...rest, fitted: { ...fitted, ...goneIn(parts, 33) } }
}
const from = (side: typeof HOME, patch: Partial<Save>, options = {}) => gameFrom(patch, { room: 'nether-creak', at: side.at, facing: side === HOME ? 'right' : 'left' }, options)
const others = (...left: string[]) => mended.filter(id => !left.includes(id))

describe('the ferry', () => {
  it('takes you to the other bank, with Osk rowing, and then goes home by itself', () => {
    // 1. Set up: you on Osk’s side of the pond, looking at the ferry
    const { session, pass, shown } = from(HOME, morning(['oar-collar']))
    const { minute } = shown().save

    // 2. Do one thing: press A, and wait
    session.pressA()
    pass(2)
    const halfWay = aboard(session.crossing.afloat)!
    const time = shown().save.minute
    pass(4)
    const over = { at: shown().at, you: session.crossing.afloat?.you, isOn: session.crossing.isOn }
    pass(5)

    // 3. Check: both of you were on it, no time went by for it, you got off at the mill, and it went back for the next one
    expect(halfWay.ferry.x).toBeGreaterThan(20)
    expect(halfWay.you!.x).toBeGreaterThan(halfWay.osk!.x)
    expect(time - minute).toBeLessThan(1)
    expect(over).toEqual({ at: MILL.at, you: null, isOn: false })
    expect(session.crossing.afloat).toBeNull()
  })

  it('has something going by on the way over, on the water and on the line at the bottom, and something else next time', () => {
    // 1. Set up: you on Osk’s side, at ten in the morning
    const { session, pass, shown } = from(HOME, morning(['oar-collar']))

    // 2. Do one thing: go over, come back and go over again, looking at what is out there each time
    const seen = Array.from({ length: 3 }, (_, trip) => {
      session.walker.face(trip % 2 ? 'left' : 'right')
      pass(0.1)
      session.pressA()
      pass(2)
      const { sight } = session.crossing
      const look = goingBy.now!({ sight } as Moment)
      const read = [shown().goal, shown().around]
      pass(12)
      return { id: sight!.id, look, read, after: [session.crossing.sight, sightWords[sight!.id] === shown().goal] }
    })

    // 3. Check: each time it was in the picture and in words, then gone, and it was never the same thing twice
    for (const { id, look, read, after } of seen) {
      expect(look).toMatch(new RegExp(`^${id}/`))
      expect(read).toEqual([sightWords[id], expect.stringContaining(sightWords[id])])
      expect(after).toEqual([null, false])
    }
    expect(new Set(seen.map(({ id }) => id)).size).toBe(3)
  })

  it('comes over to get you from the other side', () => {
    // 1. Set up: you by the mill
    const { session, pass, shown } = from(MILL, morning(['oar-collar']))

    // 2. Do one thing: wave
    session.pressA()
    pass(2)
    const coming = aboard(session.crossing.afloat)!
    pass(9)

    // 3. Check: Osk set off without you, and then you were both on their side
    expect(coming.osk).not.toBeNull()
    expect(coming.you!.x).toBe(MILL.at.x * 16 + 8)
    expect([shown().at, session.crossing.isOn]).toEqual([HOME.at, false])
  })

  it('goes once round in the middle until there is something to hold the oar', () => {
    // 1. Set up: the ferry before the oar’s collar, and after it
    const turns = [[], ['oar-collar']].map((parts) => {
      const { session, pass } = from(HOME, morning(parts))

      // 2. Do one thing: go across, and watch how far down the pond it ever is
      session.pressA()
      let most = 0
      for (let step = 0; step < 80; step++) {
        pass(0.1)
        most = Math.max(most, aboard(session.crossing.afloat)?.ferry.y ?? 0)
      }
      return most
    })

    // 3. Check: only the first of them went anywhere but straight over
    expect(turns).toEqual([20, 0])
  })

  it.each([[['about-a-gate'], FERRY.short], [['about-a-gate', 'the-other-bank'], 0]])('stops short of the mill until the two banks are speaking: %j', (seen, short) => {
    // 1. Set up: a ferry that goes straight, before the end of the side quest or after it
    const { session, pass } = from(HOME, morning(['oar-collar'], { seen }))

    // 2. Do one thing: go across
    session.pressA()
    let furthest = 0
    for (let step = 0; step < 60; step++) {
      pass(0.1)
      furthest = Math.max(furthest, aboard(session.crossing.afloat)?.ferry.x ?? 0)
    }

    // 3. Check: there is a yard left over before, and none after
    expect(furthest).toBe(FERRY.goes - short)
  })

  it('goes by itself at any hour once there is a winder, and leaves Osk where they are', () => {
    // 1. Set up: half past seven in the evening, when Osk is looking at frogs, with the winder in
    const { session, pass, shown } = from(HOME, morning(others('mill-wheel'), { minute: 19 * 60 + 30 }))
    expect(whereIs(village, session.save, 'Osk', 'nether-creak')?.at).not.toEqual(creak.spots.stage!.at)

    // 2. Do one thing: press A
    session.pressA()
    pass(2)
    const halfWay = aboard(session.crossing.afloat)!
    pass(4)

    // 3. Check: it took you, and nobody rowed
    expect(halfWay.osk).toBeNull()
    expect(shown().at).toEqual(MILL.at)
  })

  it('has you over there at once with Steady lights on', () => {
    // 1. Set up: somebody who has asked for nothing to move by itself
    const { session, pass, shown } = from(HOME, morning(), { isCalm: () => true })

    // 2. Do one thing: press A
    session.pressA()
    pass(0.1)
    const { afloat } = session.crossing
    pass(1)

    // 3. Check: the screen went dark and light again, the ferry never moved, and you are on the other side
    expect(afloat).toBeNull()
    expect(shown().at).toEqual(MILL.at)
  })

  it('waits at the mill while Osk and Perpetua make it up, and then goes home by itself', () => {
    // 1. Set up: the flag went up while you were indoors, and you come out right beside them
    const { session, pass, listen, shown } = gameFrom(morning(others('mill-wheel', 'mill-wheel-paddles')), { room: 'nether-creak', at: { x: 31, y: 12 }, facing: 'left' })
    const talking = aboard(session.crossing.afloat)?.ferry.x

    // 2. Do one thing: hear them out
    const heard = listen()
    pass(6)

    // 3. Check: the ferry was right up at the mill for all of it, and then went home
    expect(talking).toBe(FERRY.goes)
    expect(heard).toContain('Sorry!')
    expect([session.crossing.afloat, shown().save.seen.includes('the-other-bank')]).toEqual([null, true])
  })

  it('brings Osk over the water when the flag goes up in front of you, and not round by the bridge', () => {
    // 1. Set up: Osk on the landing stage and you by the mill, with one clip of the flag to go in
    const { session, pass, listen } = gameFrom(morning(others('mill-wheel', 'mill-wheel-paddles', 'flag-clips')), { room: 'nether-creak', at: { x: 38, y: 12 }, facing: 'left' })
    pass(0.1)
    const osk = () => session.actors.find(({ who }) => who === 'Osk')!.at
    const before = osk()

    // 2. Do one thing: the last clip goes in
    session.act(save => ({ save: { ...save, fitted: { ...save.fitted, ...goneIn(['flag-clips'], save.day) } }, says: [{ who: null, words: 'Up it goes.' }], fitted: 'flag-clips' }))
    pass(1)
    listen()
    pass(2)
    const halfWay = aboard(session.crossing.afloat)
    const during = osk()
    pass(4)

    // 3. Check: Osk was on the water, never went round by the bridge, and got off at the mill
    expect(before).toEqual(creak.spots.stage!.at)
    expect(during).toEqual(before)
    expect(halfWay!.osk!.x).toBeGreaterThan(260)
    expect(osk().x).toBeGreaterThan(25)
    expect(osk().y).toBeLessThan(13)
  })

  it.each([13.5, 16.5, 19.5, 22])('brings Osk by water whatever Osk was doing when the flag went up: %d o’clock', (hour) => {
    // 1. Set up: Osk at a jigsaw, at the oars, counting frogs or in for the night, and you by the mill with the last clip
    const { session, pass, listen } = gameFrom(morning(others('mill-wheel', 'mill-wheel-paddles', 'flag-clips'), { minute: hour * 60 }), { room: 'nether-creak', at: { x: 33, y: 6 }, facing: 'up' })

    // 2. Do one thing: the flag goes up, and you watch until somebody speaks
    session.act(save => ({ save: { ...save, fitted: { ...save.fitted, ...goneIn(['flag-clips'], save.day) } }, says: [{ who: null, words: 'Up it goes.' }], fitted: 'flag-clips' }))
    pass(1)
    listen()
    const dry: string[] = []
    let isSeenOnTheWater = false
    for (let step = 0; step < 80 && !session.getShown().line; step++) {
      pass(0.1)
      isSeenOnTheWater ||= (session.crossing.afloat?.osk ?? 0) === 1
      const { at } = session.actors.find(({ who }) => who === 'Osk')!
      if (!isSeenOnTheWater && at.x !== creak.spots.stage!.at.x)
        dry.push(`${at.x},${at.y}`)
    }

    // 3. Check: Osk came on the ferry, was on no path before that, and then it began
    expect(isSeenOnTheWater).toBe(true)
    expect(dry).toEqual([])
    expect(session.getShown().line?.words).toContain('The ferry has come right up')
  })

  it('has you stand and watch while Osk comes over to make it up, and cannot be called away from under them', () => {
    // 1. Set up: the flag up, Osk half way over, and you beside the ferry’s other landing stage
    const { session, pass, listen, shown } = gameFrom(morning(others('mill-wheel', 'mill-wheel-paddles', 'flag-clips')), { room: 'nether-creak', at: MILL.at, facing: 'left' })
    session.act(save => ({ save: { ...save, fitted: { ...save.fitted, ...goneIn(['flag-clips'], save.day) } }, says: [], fitted: 'flag-clips' }))
    pass(3)
    const halfWay = [session.crossing.afloat?.osk, session.crossing.isOskComing, session.crossing.noise]

    // 2. Do one thing: ask for the ferry, and try to walk off
    session.pressA()
    session.hold('test', 'down')
    pass(0.5)
    session.hold('test', null)
    pass(5.5)
    const heard = listen()

    // 3. Check: you heard it being wound over, Osk landed, the two of them spoke, and you are where you were
    expect(halfWay).toEqual([1, true, 'winding'])
    expect(session.crossing.isOskComing).toBe(false)
    expect(heard).toContain('Sorry!')
    expect(shown().at).toEqual(MILL.at)
  })

  it('has everybody on it facing every way in turn as it goes round, and not when it goes straight', () => {
    // 1. Set up: the ferry before the oar’s collar, and after it
    const faced = [[], ['oar-collar']].map((parts) => {
      const { session, pass } = from(HOME, morning(parts))

      // 2. Do one thing: go across, and watch which way you are turned
      session.pressA()
      const ways = new Set<string>()
      for (let step = 0; step < 80; step++) {
        pass(0.1)
        ways.add(aboard(session.crossing.afloat)?.turned ?? 'ahead')
      }
      return [...ways]
    })

    // 3. Check: once round, in order, and then never again
    expect(faced).toEqual([['ahead', 'right', 'down', 'left', 'up'], ['ahead']])
  })

  it('never leaves you on the water if the game is put away half way over', () => {
    // 1. Set up: half way
    const { session, pass } = from(HOME, morning(['oar-collar']))
    session.pressA()
    pass(2)

    // 2. Do one thing: keep the game as it is
    const { here } = session.kept()

    // 3. Check: it is kept with you on the other side
    expect(here.at).toEqual(MILL.at)
  })

  it('will not let you walk about on the water, or press anything there', () => {
    // 1. Set up: half way
    const { session, pass, shown } = from(HOME, morning(['oar-collar']))
    session.pressA()
    pass(2)

    // 2. Do one thing: hold a direction, press A and tap the mill
    session.hold('test', 'down')
    session.pressA()
    session.tap({ x: 35, y: 8 })
    pass(0.5)
    session.hold('test', null)

    // 3. Check: you are still on it, and nothing was said
    expect([session.crossing.isOn, shown().at, shown().line, shown().hint]).toEqual([true, MILL.at, null, null])
  })

  it.each([[['oar-collar'], 'oar'], [others('mill-wheel'), 'winding']])('is heard setting off, by whatever makes it go: %j', (parts, noise) => {
    // 1. Set up: the game, and something listening to it
    const { session, pass } = from(HOME, morning(parts))
    const played: SoundName[] = []
    hear(session, { setPlace: () => {}, setHum: () => {}, speak: () => {}, playEnding: () => {}, play: name => played.push(name) })

    // 2. Do one thing: go across
    session.pressA()
    pass(6)

    // 3. Check: once, as it left
    expect(played.filter(name => name === 'oar' || name === 'winding')).toEqual([noise])
  })
})
