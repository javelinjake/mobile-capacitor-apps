import type { Month, RoomId, Weather } from '@ld/little-fixing-core'
import type { Sky } from '@/world/air/air'
import type { Dress } from '@/world/art/kit/months'
import { MONTHS, rooms } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { createAir } from '@/world/air/air'
import { FLOCK, flockOf } from '@/world/air/flock'
import { gustAt, leaningOf } from '@/world/air/lean'
import { breathAt, BREATHS, hasBreath, sheetOver, splashAt } from '@/world/air/weather'
import { dressOf } from '@/world/dress'
import { puddlesIn } from '@/world/months/puddles'
import { standInCanvas } from './canvas'
import { pretendScene } from './pretend-scene'

const SKIES: Weather[] = ['dry', 'wind', 'rain', 'fog', 'snow']
const NOON = 12 * 60
const outdoors = (Object.keys(rooms) as RoomId[]).filter(id => rooms[id].outside)
/** Rain goes straight through it. */
const SAND: RoomId[] = ['tideline', 'sandbank']
const view = { x: 40, y: 60, width: 195, height: 220 }
const dressed = (id: RoomId, month: Month, weather: Weather): Dress => ({ ...dressOf(id, newGame(1).save), month, weather })
const sky = (dress: Dress, more: Partial<Sky> = {}): Sky => ({ id: 'street', dress, minute: NOON, lamps: 0, now: 0, isCalm: false, view, you: { x: 130, y: 170 }, steps: 0, mouths: () => [{ x: 130, y: 150 }, { x: 160, y: 150 }], ...more })
const everyDay = MONTHS.flatMap(month => SKIES.map(weather => dressed('street', month, weather)))
const depths = { ground: 0.7, air: 6000, tint: 8999 }

beforeEach(() => standInCanvas())
afterEach(() => void vi.restoreAllMocks())

describe('the weather on the screen', () => {
  it('is always the same small number of pictures', () => {
    // 1. Set up: the weather, as it is made when the village opens
    const { scene, images } = pretendScene()
    const air = createAir(scene, depths)
    const atFirst = images.length

    // 2. Do one thing: go through every month in every weather, a few seconds of each
    for (const dress of everyDay) {
      for (const now of [0, 0.7, 1.9, 4.2])
        air.draw(sky(dress, { now }))
    }

    // 3. Check: nothing was ever added
    expect(atFirst).toBeLessThanOrEqual(30)
    expect(images).toHaveLength(atFirst)
  })

  it('shows nothing on a dry day in May, and nothing indoors', () => {
    // 1. Set up: a dry day in May in the street, and a wet one in the kitchen
    const { scene, images } = pretendScene()
    const air = createAir(scene, depths)
    const shown = (dress: Dress) => {
      air.draw(sky(dress))
      return images.filter(({ isShown }) => isShown).length
    }

    // 2. Do one thing: look at each, and at the same rain from the street
    const [may, kitchen, street] = [shown(dressed('street', 'May', 'dry')), shown(dressed('kitchen', 'November', 'rain')), shown(dressed('street', 'November', 'rain'))]

    // 3. Check: only the street is wet
    expect([may, kitchen]).toEqual([0, 0])
    expect(street).toBeGreaterThan(3)
  })

  it('does not move at all when things should be calm', () => {
    // 1. Set up: where everything is, every day of the year
    const { scene, images } = pretendScene()
    const air = createAir(scene, depths)
    const drawn = (dress: Dress, now: number) => {
      air.draw(sky(dress, { now, isCalm: true }))
      return JSON.stringify(images)
    }

    // 2. Do one thing: look twice, a while apart, with steady lights on
    const moving = everyDay.filter(dress => drawn(dress, 1) !== drawn(dress, 7.3))

    // 3. Check: nothing has moved in any weather
    expect(moving).toEqual([])
  })

  it('lets go of the rain once it has stopped', () => {
    // 1. Set up: a wet day, with the rain painted
    const { scene, pictures, images } = pretendScene()
    const air = createAir(scene, depths)
    air.draw(sky(dressed('street', 'June', 'rain')))
    const wet = pictures.size

    // 2. Do one thing: wake up to a dry one in May
    air.draw(sky(dressed('street', 'May', 'dry')))

    // 3. Check: the pictures of rain are gone, and nothing is still holding one
    expect(wet).toBeGreaterThan(2)
    expect(pictures.size).toBe(0)
    expect(images.filter(({ key }) => key.startsWith('air/'))).toEqual([])
  })

  it('costs nothing more to walk about in, however long you stay out', () => {
    // 1. Set up: a wet day in November, and everything there is to paint for it painted in the first two seconds
    const { scene, work } = pretendScene()
    const air = createAir(scene, depths)
    const mouths = vi.fn(() => [])
    const step = (frame: number) => air.draw(sky(dressed('street', 'November', 'rain'), { now: frame / 60, view: { ...view, x: frame, y: frame % 40 }, you: { x: 100 + frame, y: 170 }, steps: Math.floor(frame / 16), mouths }))
    for (let frame = 0; frame < 120; frame++)
      step(frame)
    const atFirst = work.splice(0).length

    // 2. Do one thing: walk about in it for ten more
    for (let frame = 120; frame < 720; frame++)
      step(frame)

    // 3. Check: a few pictures at the start and then not one more, and nobody was asked where anybody’s mouth is
    expect(atFirst).toBeGreaterThan(3)
    expect(atFirst).toBeLessThan(12)
    expect(work).toEqual([])
    expect(mouths).not.toHaveBeenCalled()
  })

  it('thins the fog as you walk through it, and never clears it', () => {
    // 1. Set up: a foggy day in November
    const foggy = dressed('harbour', 'November', 'fog')

    // 2. Do one thing: walk two hundred steps into it
    const thick = [0, 10, 30, 200].map(steps => sheetOver(foggy, NOON, steps)!.thick)

    // 3. Check: thinner each time, and still there at the end
    expect(thick).toEqual(thick.toSorted((one, other) => other - one))
    expect(new Set(thick).size).toBe(4)
    expect(thick.at(-1)).toBeGreaterThan(0.3)
  })

  it('has mist on an October morning that is gone by ten', () => {
    // 1. Set up: a dry day in October, and one in July
    const thickness = (month: Month, hour: number) => sheetOver(dressed('allotments', month, 'dry'), hour * 60, 0)?.thick ?? 0

    // 2. Do one thing: look at seven, at nine and at ten
    const [seven, nine, ten] = [7, 9, 10].map(hour => thickness('October', hour)) as [number, number, number]

    // 3. Check: it goes, and July never had any
    expect(seven).toBeGreaterThan(nine)
    expect(nine).toBeGreaterThan(0)
    expect(ten).toBe(0)
    expect(thickness('July', 7)).toBe(0)
  })

  it('lands rain on open ground, and nowhere else', () => {
    // 1. Set up: a whole map of the harbour, most of which is sea
    const harbour = rooms.harbour
    const all = { x: 0, y: 0, width: harbour.width * 16, height: harbour.height * 16 }

    // 2. Do one thing: watch four hundred drops
    const drops = Array.from({ length: 400 }, (_, drop) => splashAt(drop % 10, { now: drop * 0.42, isCalm: false }, all, harbour))

    // 3. Check: some land, some are lost, and the ones that land are on something you could stand on
    const landed = drops.filter(drop => drop !== null)
    expect(landed.length).toBeGreaterThan(40)
    expect(landed.length).toBeLessThan(400)
    expect(landed.filter(({ x, y }) => harbour.map[Math.floor(y / 16)]![Math.floor(x / 16)] === '#')).toEqual([])
  })

  it('keeps the rain off the floor of the ticket hall', () => {
    // 1. Set up: a whole map of the station, whose front is off so that you can see in under the glass
    const { station } = rooms
    const all = { x: 0, y: 0, width: station.width * 16, height: station.height * 16 }

    // 2. Do one thing: watch four hundred drops
    const landed = Array.from({ length: 400 }, (_, drop) => splashAt(drop % 10, { now: drop * 0.42, isCalm: false }, all, station)).filter(drop => drop !== null)

    // 3. Check: plenty land on the platform and past it, and none in the hall, which is open to walk on
    expect(station.map.slice(0, 8).some(row => /[^#]/.test(row))).toBe(true)
    expect(landed.length).toBeGreaterThan(40)
    expect(Math.min(...landed.map(({ y }) => y))).toBeGreaterThanOrEqual(8 * 16)
  })
})

describe('what is in the air', () => {
  it('is no more than ten small things, and none of them out in the wet', () => {
    // 1. Set up: every month in every weather
    const flying = everyDay.map(dress => ({ dress, flock: flockOf(dress, 0) }))

    // 2. Do one thing: find the wet days with something flying, and the windy ones with nothing
    const wet = flying.filter(({ dress, flock }) => ['rain', 'fog', 'snow'].includes(dress.weather) && flock !== null)
    const still = flying.filter(({ dress, flock }) => dress.weather === 'wind' && flock === null)

    // 3. Check: there are neither
    expect(FLOCK).toBe(10)
    expect([wet, still]).toEqual([[], []])
  })

  it('has gone to bed by the time the lamps are lit, all but the leaves', () => {
    // 1. Set up: what is about in each month on a dry day
    const about = (lamps: number) => MONTHS.map(month => flockOf(dressed('street', month, 'dry'), lamps)).filter(flock => flock !== null)

    // 2. Do one thing: light the lamps
    const [day, night] = [about(0), about(1)]

    // 3. Check: the swifts, the bees and the gulls have gone, and what only falls goes on falling
    expect(day).toEqual(['swifts', 'bees', 'gulls', 'threads', 'leaves', 'petals'])
    expect(night).toEqual(['threads', 'leaves', 'petals'])
  })

  it('shows your breath in winter, and not in the summer or in a warm room', () => {
    // 1. Set up: the high street and the kitchen
    const seen = (id: RoomId) => MONTHS.filter(month => hasBreath(dressed(id, month, 'dry')))

    // 2. Do one thing: breathe out in each, all year
    const [street, kitchen] = [seen('street'), seen('kitchen')]

    // 3. Check: four cold months outdoors, and never by the oven
    expect(street).toEqual(['November', 'December', 'January', 'February'])
    expect(kitchen).toEqual([])
  })

  it('has a picture for a breath right up to the moment it has gone', () => {
    // 1. Set up: a cold minute, a thousandth of a second at a time. A breath that ran out exactly on one of them used to stop the game
    const moments = Array.from({ length: 60_000 }, (_, index) => index / 1000)

    // 2. Do one thing: look at every breath there is
    const frames = new Set(moments.flatMap(now => Array.from({ length: BREATHS }, (_, index) => breathAt(index, { now, isCalm: false })?.frame)))

    // 3. Check: the three pictures there are, or none
    expect([...frames].sort()).toEqual([0, 1, 2, undefined])
  })

  it('leans the washing on a windy day, and holds it there when things should be calm', () => {
    // 1. Set up: Ida’s washing, on the hill
    const washing = { name: 'washing' }
    const gusts = (isCalm: boolean) => new Set([0, 0.2, 0.4, 0.6, 0.8].map(now => gustAt({ now, isCalm }, 50)))

    // 2. Do one thing: hang it out on a dry day and on a windy one
    const [dry, windy] = [leaningOf('observatory', washing, dressed('observatory', 'March', 'dry')), leaningOf('observatory', washing, dressed('observatory', 'March', 'wind'))]

    // 3. Check: it leans in the wind, by more than one amount, and by only one with steady lights on
    expect(dry).toBeNull()
    expect(windy).not.toBeNull()
    expect(gusts(false).size).toBeGreaterThan(2)
    expect(gusts(true).size).toBe(1)
  })

  it('has a picture for every moment of somebody’s breath, down to the very last', () => {
    // 1. Set up: a cold day, and the moment the first puff is over, which is 1.1 seconds after it came out
    const { scene } = pretendScene()
    const air = createAir(scene, depths)
    const cold = dressed('street', 'February', 'dry')

    // 2. Do one thing: draw every hundredth of a second up to it, and just past it
    const drawAll = () => Array.from({ length: 121 }, (_, hundredth) => air.draw(sky(cold, { now: hundredth / 100 })))

    // 3. Check: nothing ran out of pictures, and by then it has gone
    expect(drawAll).not.toThrow()
    expect(breathAt(0, { now: 1.1, isCalm: false })).toBeNull()
  })

  it('leaves puddles in the same places whenever it rains, and only then', () => {
    // 1. Set up: every place outdoors but the high street, whose puddles are painted into it, and the beach
    const wet = outdoors.filter(id => id !== 'street' && !SAND.includes(id))

    // 2. Do one thing: have it rain in June, and again in October
    const [june, october, dry] = [['June', 'rain'] as const, ['October', 'rain'] as const, ['June', 'dry'] as const].map(([month, weather]) => wet.map(id => puddlesIn(id, dressed(id, month, weather)).map(({ x, feet }) => `${x},${feet}`)))

    // 3. Check: a few in each place, where they were, none in the dry, none on sand, and none half on the pier and half off it
    expect(SAND.flatMap(id => puddlesIn(id, dressed(id, 'June', 'rain')))).toEqual([])
    expect(june!.every(spots => spots.length >= 3 && spots.length <= 7)).toBe(true)
    expect(puddlesIn('pier', dressed('pier', 'June', 'rain')).filter(({ x }) => x < 112 && x + 28 > 112)).toEqual([])
    expect(october).toEqual(june)
    expect(dry!.flat()).toEqual([])
  })

  it('freezes what is left of them in February, where they were, until it rains again', () => {
    // 1. Set up: where the puddles are when it rains, in every place outdoors but the high street and the beach
    const places = outdoors.filter(id => id !== 'street' && !SAND.includes(id))
    const spots = (month: Month, weather: Weather) => places.map(id => puddlesIn(id, dressed(id, month, weather)).map(({ sheet, x, feet }) => ({ isIce: sheet.includes('ice'), at: `${x},${feet}` })))
    const wet = spots('February', 'rain')

    // 2. Do one thing: look at the same ground on a dry day in February
    const frozen = spots('February', 'dry')

    // 3. Check: ice in some of the same dips, water in all of them in the rain, and no ice in March
    expect(frozen.every((found, index) => found.length >= 3 && found.every(({ isIce, at }) => isIce && wet[index]!.some(puddle => puddle.at === at)))).toBe(true)
    expect(wet.flat().filter(({ isIce }) => isIce)).toEqual([])
    expect(spots('March', 'dry').flat()).toEqual([])
  })
})
