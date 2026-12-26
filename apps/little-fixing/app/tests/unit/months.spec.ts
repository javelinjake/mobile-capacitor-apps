import type { Month, RoomId, Save, Weather } from '@ld/little-fixing-core'
import type { Dress } from '@/world/art/kit/months'
import type { Moment, Place } from '@/world/places/types'
import { isFree, lightAt, MONTHS, rooms, village, weatherOn } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { LEANS } from '@/world/air/lean'
import { dyeOf, wearing } from '@/world/art/kit/months'
import { dressOf, isSameDress, KEPT, paintedFor, SHELTERED } from '@/world/dress'
import { spritesFor, thingsFor } from '@/world/months'
import { places } from '@/world/places'
import { setStage } from '@/world/stage'
import { standInCanvas } from './canvas'
import { pretendScene } from './pretend-scene'

// Phaser itself will not start without a screen, and all the stage asks of it is a number.
vi.mock('phaser', () => ({ BlendModes: { MULTIPLY: 1 } }))

const start = newGame(1).save
const done: Save = { ...start, day: 60, hasTicket: true, place: 'works-3', fitted: Object.fromEntries(village.parts.map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }])), seen: ['the-light'] }
const everywhere = Object.entries(places) as [RoomId, Place][]
const outdoors = everywhere.filter(([id]) => rooms[id].outside).map(([id]) => id)
const dressed = (id: RoomId, month: Month, weather: Weather = 'dry'): Dress => ({ ...dressOf(id, start), month, weather, day: 3 })
const at = (now = 0, isCalm = false, save = done): Moment => ({ save, now, isCalm, lamps: 1, you: { x: 0, y: 0 } })
const allThings = MONTHS.flatMap(month => everywhere.flatMap(([id]) => thingsFor(id, dressed(id, month)).map(thing => ({ id, month, thing }))))
const lookAt = ({ thing }: typeof allThings[number], moment: Moment) => thing.now ? thing.now(moment) : Object.keys(thing.looks)[0]!
const paint = (found: typeof allThings[number]) => paintedFor(dressed(found.id, found.month), found.id, found.thing, () => typeof found.thing.looks === 'function' ? found.thing.looks(lookAt(found, at())!) : found.thing.looks[lookAt(found, at())!]!())

/** Every stroke that goes into painting something, colour and all. */
function strokesOf(dress: Dress | null, painting: () => unknown): string {
  const strokes: string[] = []
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
    const kept: Record<string | symbol, unknown> = { fillRect: (...where: number[]) => void strokes.push(`${String(kept.fillStyle)} ${where.join()}`) }
    return new Proxy(kept, { get: (_, name) => name in kept ? kept[name] : () => ({ data: [] }) }) as never
  })
  if (dress)
    wearing(dress, painting)
  else
    painting()
  return strokes.join('\n')
}

beforeEach(() => standInCanvas())
afterEach(() => void vi.restoreAllMocks())

describe('what a month does to a place', () => {
  it('leaves a dry day in May exactly as it was drawn', () => {
    // 1. Set up: every place, painted with no month at all
    const before = everywhere.map(([, place]) => strokesOf(null, place.paint))

    // 2. Do one thing: paint them all for May
    const inMay = everywhere.map(([id, place]) => strokesOf(dressed(id, 'May'), place.paint))

    // 3. Check: not one stroke is different, nothing has been put out, and nothing is away
    expect(inMay).toEqual(before)
    expect(everywhere.filter(([id, { sprites }]) => dyeOf(dressed(id, 'May')) !== null || spritesFor(id, sprites, dressed(id, 'May')).length !== sprites.length)).toEqual([])
  })

  it('makes every outdoor place look different in each of the twelve', () => {
    // 1. Set up: nothing but the places outdoors
    const paintings = (id: RoomId) => MONTHS.map(month => strokesOf(dressed(id, month), places[id].paint))

    // 2. Do one thing: paint each of them twelve times
    const alike = outdoors.filter(id => new Set(paintings(id)).size < MONTHS.length)

    // 3. Check: no two months are painted the same anywhere
    expect(outdoors.length).toBeGreaterThan(6)
    expect(alike).toEqual([])
  })

  it('brings at least two things to every place outdoors', () => {
    // 1. Set up: every month but May, which has what was there already
    const months = MONTHS.filter(month => month !== 'May')

    // 2. Do one thing: look for a place that has been left out
    const bare = months.flatMap(month => outdoors.filter(id => new Set(allThings.filter(found => found.id === id && found.month === month).map(({ thing }) => thing.sheet)).size < 2).map(id => `${id} in ${month}`))

    // 3. Check: there is none
    expect(bare).toEqual([])
  })

  it('never stands anything where somebody can walk', () => {
    // 1. Set up: the tiles you can stand on in each place, before anything is mended and after
    const isOpen = (id: RoomId, x: number, y: number) => [start, done].some(save => isFree(rooms[id], save, { x, y }, []))
    const standing = allThings.filter(({ thing }) => thing.on === 'ground')

    // 2. Do one thing: look at the tiles under the feet of everything that stands on the ground, a little in from each side
    const inTheWay = standing.filter((found) => {
      const { x, feet } = found.thing
      const { width } = paint(found)
      return [0.25, 0.5, 0.75].some(along => isOpen(found.id, Math.floor((x + width * along) / 16), Math.floor((feet - 3) / 16)))
    }).map(({ id, month, thing }) => `${thing.sheet} in ${id} in ${month}`)

    // 3. Check: they are all blocked, so the map is the same all year
    expect(standing.length).toBeGreaterThan(50)
    expect(inTheWay).toEqual([])
  })

  it('has a jug of whatever is out in every home and shop, and none in May', () => {
    // 1. Set up: the rooms with somewhere to put one
    const jugsIn = (month: Month) => everywhere.filter(([id]) => thingsFor(id, dressed(id, month)).some(({ sheet }) => sheet === 'month-jug')).map(([id]) => id)

    // 2. Do one thing: look round them all in every month
    const found = MONTHS.map(jugsIn)

    // 3. Check: the same rooms all year but May, and a different bunch in each month
    const [may, ...others] = found
    const jug = (month: Month) => allThings.find(({ month: when, thing }) => when === month && thing.sheet === 'month-jug')!
    expect(may).toEqual([])
    expect(others.every(ids => ids.join() === others[0]!.join() && ids.length >= 8)).toBe(true)
    expect(new Set(MONTHS.slice(1).map(month => strokesOf(dressed('kitchen', month), () => paint(jug(month))))).size).toBe(11)
  })

  it('holds everything it brings still when things should be calm', () => {
    // 1. Set up: ten seconds, four times a second
    const moments = Array.from({ length: 40 }, (_, index) => index / 4)

    // 2. Do one thing: watch each thing with steady lights on
    const moving = allThings.filter(found => new Set(moments.map(now => JSON.stringify([lookAt(found, at(now, true)), found.thing.at?.(at(now, true))]))).size > 1)

    // 3. Check: nothing moved
    expect(moving.map(({ thing }) => thing.sheet)).toEqual([])
  })

  it('sends the bees and the sunbeams away when it is not that kind of day', () => {
    // 1. Set up: how many of each there are in the station and the allotments
    const count = (month: Month, weather: Weather) => (['station', 'allotments'] as const).map(id => spritesFor(id, places[id].sprites, dressed(id, month, weather)).filter(({ name }) => /^(?:bee|butterfly|sunbeams)/.test(name)).length)

    // 2. Do one thing: look on a dry day in May, in the rain, and in January
    const [dry, wet, cold] = [count('May', 'dry'), count('May', 'rain'), count('January', 'dry')]

    // 3. Check: all there, then none, then only the station’s sunbeams
    expect(dry.every(found => found > 0)).toBe(true)
    expect(wet).toEqual([0, 0])
    expect(cold).toEqual([1, 0])
  })

  it('has glow-worms on the hill from May to September, and never in the rain', () => {
    // 1. Set up: how many of them there are up there
    const count = (month: Month, weather: Weather) => spritesFor('observatory', places.observatory.sprites, dressed('observatory', month, weather)).filter(({ name }) => name.startsWith('worm-')).length

    // 2. Do one thing: look in every month, and once in the rain
    const glowing = MONTHS.filter(month => count(month, 'dry') > 0)
    const wet = count('June', 'rain')

    // 3. Check: the warm months, and only when it is dry
    expect(glowing).toEqual(['May', 'June', 'July', 'August', 'September'])
    expect(wet).toBe(0)
  })

  it('takes the gold out of the light at the allotments when there is no sun', () => {
    // 1. Set up: noon at the allotments, and a day of each kind of weather
    const noon = lightAt(12 * 60)
    const dayOf = (weather: Weather) => {
      const day = Array.from({ length: 84 }, (_, index) => index + 1).find(tried => weatherOn({ seed: 3, day: tried }) === weather)
      return { ...at().save, seed: 3, day: day! }
    }

    // 2. Do one thing: ask what colour the light is on each
    const blueOn = (weather: Weather) => places.allotments.light!(dayOf(weather), noon).colour[2]

    // 3. Check: gold in the dry and the wind, and as plain as anywhere else under cloud
    expect((['dry', 'wind'] as const).map(blueOn)).toEqual([192, 192])
    expect((['rain', 'fog', 'snow'] as const).map(blueOn)).toEqual([255, 255, 255])
  })

  it('knows by name only things that are there', () => {
    // 1. Set up: the names that are kept green, kept dry, or blown about
    const named = [KEPT, SHELTERED, LEANS].flatMap(list => (Object.entries(list) as [RoomId, readonly string[] | object][]).flatMap(([id, names]) => (Array.isArray(names) ? names as string[] : Object.keys(names)).map(name => ({ id, name }))))

    // 2. Do one thing: look for each in its own place
    const missing = named.filter(({ id, name }) => !places[id].sprites.some(sprite => sprite.name === name))

    // 3. Check: every one is found
    expect(missing).toEqual([])
  })
})

describe('changing the month', () => {
  it('lets go of the old pictures, and paints only the place you are in', () => {
    // 1. Set up: the high street on the last day of September
    const { scene, pictures, images } = pretendScene()
    const september = setStage(scene, 'street', dressed('street', 'September'))
    september.draw(at(), { part: null, since: 9 })
    const before = { pictures: pictures.size, images: images.length }

    // 2. Do one thing: take it down, and put October up
    september.strike()
    const left = { pictures: pictures.size, images: images.filter(({ isGone }) => !isGone).length }
    setStage(scene, 'street', dressed('street', 'October')).draw(at(), { part: null, since: 9 })

    // 3. Check: nothing was left behind, and everything painted since is the high street
    expect(before.pictures).toBeGreaterThan(20)
    expect(left).toEqual({ pictures: 0, images: 0 })
    expect([...pictures].filter(key => !key.startsWith('street/'))).toEqual([])
  })

  it('paints a place again only when it would look different', () => {
    // 1. Set up: a year of days in the street, and what each is painted for
    const days = Array.from({ length: 84 }, (_, index) => dressOf('street', { seed: 3, day: index + 1 }))

    // 2. Do one thing: go through the year, a night at a time
    const repainted = days.filter((dress, index) => index > 0 && !isSameDress(days[index - 1]!, dress))
    const isMissed = days.some((dress, index) => index > 0 && dress.month !== days[index - 1]!.month && isSameDress(days[index - 1]!, dress))

    // 3. Check: at the start of every month, and not every morning
    expect(isMissed).toBe(false)
    expect(repainted.length).toBeGreaterThanOrEqual(11)
    expect(repainted.length).toBeLessThan(70)
  })
})
