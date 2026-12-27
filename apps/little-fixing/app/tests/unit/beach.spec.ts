import type { Beach, Save } from '@ld/little-fixing-core'
import type { Speakers } from '@/game/hearing'
import type { Kept } from '@/game/kept'
import type { Sprite } from '@/world/places/types'
import { finds, lyingAt, lyingOn, MONTHS, rooms, village } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { feel } from '@/game/feeling'
import { hear } from '@/game/hearing'
import { createSession } from '@/game/session'
import { newGame } from '@/game/store'
import { lumpy, speckled } from '@/world/art/icons/from-the-beach'
import { dressOf } from '@/world/dress'
import { spritesFor } from '@/world/months'
import { places } from '@/world/places'
import { standInCanvas } from './canvas'
import { gameFrom } from './play'
import { playToTheEnd } from './to-the-end'

beforeEach(() => standInCanvas())
afterEach(() => vi.restoreAllMocks())

const { save: fresh } = newGame(1)
const everywhere = village.areas.map(({ id }) => id)
const ON_THE_SAND: Kept['here'] = { room: 'tideline', at: { x: 1, y: 6 }, facing: 'right' }
const morning = (day: number, patch: Partial<Save> = {}): Save => ({ ...fresh, day, open: everywhere, ...patch })
/** The names of what is drawn lying about, at one moment in a game. */
const drawn = (beach: Beach, save: Save, name = 'tide', isCalm = false, now = 0, lamps = 0) => places[beach].sprites.filter(sprite => new RegExp(`^${name}-\\d`).test(sprite.name)).map(({ now: look }) => look!({ save, now, isCalm, lamps, you: { x: 0, y: 0 } })).filter(look => look !== null)
const tileOf = (spot: number) => rooms.tideline.things.find(({ id }) => id === `tide-${spot}`)!.at[0]!
/** The first place on the sand where one of these is lying. */
const spotWith = (save: Save, what: 'bit' | 'find') => Array.from({ length: 14 }, (_, spot) => spot).find(spot => what in (lyingAt(save, 'tideline', spot) ?? {}))!
/** The first morning after the fifth with a find on the sand. */
const findMorning = Array.from({ length: 40 }, (_, index) => 37 + index).find(day => spotWith(morning(day), 'find') !== undefined)!

describe('what the tide has left', () => {
  it('is drawn where it is lying, on both beaches, every morning of a year', () => {
    // 1. Set up: every morning of a year, with nothing picked up
    const mornings = Array.from({ length: 84 }, (_, index) => morning(index + 5))

    // 2. Do one thing: count what is drawn against what is there
    const wrong = (['tideline', 'sandbank'] as const).flatMap(beach => mornings.filter(save => drawn(beach, save).length !== lyingOn(save, beach).length))

    // 3. Check: the same, every time
    expect(wrong).toEqual([])
  })

  it('goes when you tap it and stays gone, and turns up in your bag', () => {
    // 1. Set up: an ordinary morning, standing on the sand
    const { session, pass, listen, shown } = gameFrom({ day: 37, open: everywhere }, ON_THE_SAND)
    const spot = spotWith(shown().save, 'bit')
    const before = drawn('tideline', shown().save).length

    // 2. Do one thing: tap one of them, and hear anything there is to hear
    session.tap(tileOf(spot))
    pass(8)
    listen()

    // 3. Check: one fewer on the sand, and one more to sort
    expect(drawn('tideline', shown().save)).toHaveLength(before - 1)
    expect(lyingAt(shown().save, 'tideline', spot)).toBeNull()
    expect(shown().save.beach.bits).toBe(1)
  })

  it('glints now and then by day, and never for somebody who has asked for steady lights', () => {
    // 1. Set up: ten seconds of an ordinary morning
    const seconds = Array.from({ length: 100 }, (_, index) => index / 10)
    const glints = (isCalm: boolean, lamps = 0) => seconds.flatMap(now => drawn('tideline', morning(37), 'glint', isCalm, now, lamps)).length

    // 2. Do one thing: watch it both ways, and once more in the dark
    const [lively, calm, dark] = [glints(false), glints(true), glints(false, 1)]

    // 3. Check: some, none, and none
    expect(lively).toBeGreaterThan(0)
    expect([calm, dark]).toEqual([0, 0])
  })

  it('is never behind anything, whatever the month has put on the sand', () => {
    // 1. Set up: a year of both beaches, and everything standing on each of them
    const both = ['tideline', 'sandbank'] as const
    const you = { x: 0, y: 0 }
    const boxOf = ({ x, feet, looks }: Sprite, look: string) => {
      const { width, height } = typeof looks === 'function' ? looks(look) : looks[look]!()
      return { left: x, right: x + width, top: feet - height, feet }
    }

    // 2. Do one thing: hold every place something can lie against everything drawn in front of it
    const hidden = both.flatMap(beach => MONTHS.flatMap((month, index) => {
      const save = morning(index * 7 + 1, { rewards: ['harbour'] })
      const all = spritesFor(beach, places[beach].sprites, { ...dressOf(beach, save), weather: 'dry' }).filter(({ layer = 'standing' }) => layer === 'standing')
      const spots = rooms[beach].things.filter(({ use }) => use.kind === 'washed-up').map(({ at: [tile] }) => ({ left: tile!.x * 16 + 2, right: tile!.x * 16 + 14, top: tile!.y * 16, feet: tile!.y * 16 + 14 }))
      return all.filter(({ name }) => !/^(?:tide-|glint-|gull)/.test(name)).flatMap((sprite) => {
        const look = sprite.now ? sprite.now({ save, now: 0, isCalm: true, lamps: 0, you }) : Object.keys(sprite.looks)[0]!
        if (!look)
          return []
        const box = boxOf(sprite, look)
        const across = (spot: typeof spots[number]) => Math.min(box.right, spot.right) - Math.max(box.left, spot.left)
        const down = (spot: typeof spots[number]) => Math.min(box.feet, spot.feet) - Math.max(box.top, spot.top)
        return spots.filter(spot => box.feet > spot.feet && across(spot) > 3 && down(spot) > 3).map(spot => `${sprite.sheet ?? sprite.name} over ${(spot.left - 2) / 16},${spot.top / 16} on the ${beach} in ${month}`)
      })
    }))

    // 3. Check: nothing is
    expect(hidden).toEqual([])
  })
})

describe('the signs', () => {
  it('point to the beach once the tide is out, and up to the harbour once there is a way in', () => {
    // 1. Set up: the fourth of May and the fifth, and then a day in June with the harbour open
    const saves = [morning(4, { open: ['home', 'street'] }), morning(5, { open: ['home', 'street'] }), morning(9, { hasTicket: true })]
    const isUp = (room: 'street' | 'tideline', name: string, save: Save) => places[room].sprites.find(sprite => sprite.name === name)!.now!({ save, now: 0, isCalm: false, lamps: 0, you: { x: 0, y: 0 } }) !== null

    // 2. Do one thing: look for both on each
    const signs = saves.map(save => [isUp('street', 'beach-sign', save), isUp('tideline', 'path-sign', save)])

    // 3. Check: neither, then the one, then both
    expect(signs).toEqual([[false, false], [true, false], [true, true]])
  })
})

describe('the village from the sandbank', () => {
  it('has the lighthouse and the big wheel lit only once you have mended them', () => {
    // 1. Set up: nothing mended, then the wheel, then the light as well
    const gear = { day: 1, plastic: 'PETG' as const, pieces: 1 }
    const wheel = { 'big-wheel-gear': gear }
    const saves = [morning(30), morning(60, { fitted: wheel }), morning(80, { fitted: { ...wheel, 'lens-gear': { ...gear, pieces: 8 } } })]

    // 2. Do one thing: look back at the village after dark
    const lit = saves.map(save => places.sandbank.sprites.filter(({ isLit, now }) => isLit && now!({ save, now: 0, isCalm: false, lamps: 1, you: { x: 0, y: 0 } })).map(({ name }) => name))

    // 3. Check: neither, one, and both
    expect(lit).toEqual([[], ['far-wheel-lit'], ['far-light-lit', 'far-wheel-lit']])
  })
})

describe('picking something up', () => {
  /** Yesterday they picked up five things, so today starts from nothing. */
  const yesterday = { day: findMorning - 1, taken: ['a', 'b', 'c', 'd', 'e'], bits: 4 }
  function pickUp(what: 'bit' | 'find') {
    const game = gameFrom({ day: findMorning, open: everywhere, beach: yesterday }, ON_THE_SAND)
    const heard: string[] = []
    const speakers = { setPlace: () => {}, setHum: () => {}, speak: () => {}, playEnding: () => {}, play: (name: string) => void (name.startsWith('step-') || heard.push(name)) } as Speakers
    hear(game.session, speakers)
    feel(game.session, { tick: strength => void heard.push(`a ${strength} tick`), buzz: type => void heard.push(`a ${type} buzz`) })
    game.session.tap(tileOf(spotWith(game.shown().save, what)))
    game.pass(12)
    return heard
  }

  it.each([
    { what: 'bit', heard: ['a light tick', 'pick-up'] },
    { what: 'find', heard: ['a success buzz', 'find'] },
  ] as const)('has a sound and a feel of its own for a $what', ({ what, heard }) => {
    // 1. Set up: a morning with both on the sand, the day after you picked up five things

    // 2. Do one thing: pick one up
    const now = pickUp(what)

    // 3. Check: once each
    expect(now.toSorted()).toEqual(heard)
  })
})

describe('things made of Beach', () => {
  const ROWS = ['............', '...KKKKKK...', '..KaaaaaaK..', '..KaaaaaaK..', '..KabbbbaK..', '..KabbbbaK..', '..KabbbbaK..', '..KabbbbaK..', '..KaaaaaaK..', '..KaaaaaaK..', '...KKKKKK...', '............']

  it('are speckled all over in the same shape, and in another shape when the filament is lumpy', () => {
    // 1. Set up: a plain box
    const shapeOf = (rows: string[]) => rows.map(row => row.replace(/[^.]/g, '#'))

    // 2. Do one thing: make it both ways
    const [even, uneven] = [speckled(ROWS), lumpy(ROWS)]

    // 3. Check: specks inside the same outline, and lumps that you could tell in the dark
    expect(even).not.toEqual(ROWS)
    expect(shapeOf(even)).toEqual(shapeOf(ROWS))
    expect(shapeOf(uneven)).not.toEqual(shapeOf(even))
    expect(uneven.map(row => row.length)).toEqual(ROWS.map(row => row.length))
  })

  it('show on the shelf what sort of spool it is', () => {
    // 1. Set up: three prints of it, even and lumpy
    const saves = [undefined, 3].map(lumps => morning(30, { finishes: { ...fresh.finishes, beach: 3 }, beach: { day: 29, taken: [], bits: 0, ...(lumps ? { lumpy: lumps } : {}) } }))

    // 2. Do one thing: look at the shelf in your bedroom
    const looks = saves.map(save => places.bedroom.sprites.find(({ name }) => name === 'finishes')!.now!({ save, now: 0, isCalm: false, lamps: 0, you: { x: 0, y: 0 } }))

    // 3. Check: two different spools
    expect(new Set(looks).size).toBe(2)
    expect(looks).not.toContain(null)
  })
})

describe('the whole game, by the beach', () => {
  it('can be finished by somebody who goes along it every other morning, sorts at Dov’s and winds their own', { timeout: 180_000 }, () => {
    // 1. Set up: the first morning, and somebody who likes a walk before they start
    const session = createSession(newGame(9), { village, roll: () => 0.5, onFit: () => {} })

    // 2. Do one thing: play, until the morning after the light comes back
    const { save, mended, visited, lately } = playToTheEnd(session, { goesToTheBeach: true })

    // 3. Check: all 60 and no later for it, with filament they wound themselves, nothing left to sort, and finds in the tray that are all different
    expect(mended, lately).toBe(60)
    expect(save.day).toBeLessThanOrEqual(52)
    expect(visited.has('tideline')).toBe(true)
    expect(save.finishes.beach).toBeGreaterThanOrEqual(6)
    expect(save.beach.lumpy).toBeUndefined()
    const found = finds.filter(({ id }) => save.finds[id])
    expect(found.length).toBeGreaterThanOrEqual(8)
    expect(Object.values(save.finds).every(count => count === 1)).toBe(true)
  })
})
