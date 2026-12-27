import type { AreaId, Month, RoomId, Weather } from '@ld/little-fixing-core'
import type { Dress } from '@/world/art/kit/months'
import type { Place } from '@/world/places/types'
import { isTooColdToSitOut, MONTHS, press, rooms, village } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stripUrl } from '@/features/notebook/line-picture'
import { paintBeach } from '@/features/notebook/map-buildings'
import { mapUrl } from '@/features/notebook/map-picture'
import { newGame } from '@/game/store'
import { SNOW, wearing } from '@/world/art/kit/months'
import { paintKitchen } from '@/world/art/kitchen'
import { picture } from '@/world/art/paint'
import { paintRoom } from '@/world/art/room'
import { paintTitle } from '@/world/art/scenes/title'
import { dressOf } from '@/world/dress'
import { thingsFor } from '@/world/months'
import { places } from '@/world/places'
import { standInCanvas } from './canvas'
import { strokesOf } from './strokes'

vi.mock('phaser', () => ({ BlendModes: { MULTIPLY: 1 } }))

const { save } = newGame(1)
const dressed = (id: RoomId, month: Month, weather: Weather = 'dry'): Dress => ({ ...dressOf(id, save), month, weather, day: 3 })
const outdoors = (Object.entries(places) as [RoomId, Place][]).filter(([id]) => rooms[id].outside).map(([id]) => id)

interface Seen { id: RoomId, month: Month, name: string, on: string, left: number, right: number, top: number, bottom: number }
/** Everything a month brings outdoors, and the box it is drawn in. */
function seen(): Seen[] {
  return MONTHS.flatMap(month => outdoors.flatMap(id => thingsFor(id, dressed(id, month)).map((thing) => {
    const { width, height } = typeof thing.looks === 'function' ? thing.looks('0') : Object.values(thing.looks)[0]!()
    const up = typeof thing.layer === 'string' || thing.on === 'ground' ? 0 : thing.at?.({ save, now: 0, isCalm: true, lamps: 0, you: { x: 0, y: 0 } }).y ?? 0
    return { id, month, name: thing.sheet, on: thing.on, left: thing.x, right: thing.x + width, top: Math.round(thing.feet + up - height), bottom: Math.round(thing.feet + up) }
  })))
}
const overlaps = (one: Pick<Seen, 'left' | 'right' | 'top' | 'bottom'>, other: Seen) => one.left < other.right && other.left < one.right && one.top < other.bottom && other.top < one.bottom
const said = ({ name, id, month }: Seen) => `${name} in ${id} in ${month}`
function lookOf(id: RoomId, name: string, dress: Dress) {
  const { looks } = places[id].sprites.find(sprite => sprite.name === name)!
  return strokesOf(dress, () => typeof looks === 'function' ? looks('') : Object.values(looks)[0]!())
}

/** The same strokes whatever colour they are, since sand and grass change with the month and a sandcastle does not. */
const shapeOf = (strokes: string) => strokes.replaceAll(/#\w+/g, '')

beforeEach(() => standInCanvas())
afterEach(() => void vi.restoreAllMocks())

describe('where a month puts things', () => {
  it('never puts anything over the arcade window, or on the bit of sand the gull walks up and down', () => {
    // 1. Set up: the window, and as far as the gull goes
    const WINDOW = { id: 'pier', left: 337, right: 373, top: 84, bottom: 109 }
    const GULL = { id: 'street', left: 262, right: 282, top: 352, bottom: 363 }

    // 2. Do one thing: look for anything drawn over either, in any month
    const over = seen().filter(({ on }) => on !== 'floor').filter(thing => [WINDOW, GULL].some(patch => patch.id === thing.id && overlaps(patch, thing)))

    // 3. Check: there is nothing
    expect(over.map(said)).toEqual([])
  })

  it('ties both ends of every string of lights and bunting to something', () => {
    // 1. Set up: every string over the street or the lane, and the lamp posts there
    const strings = seen().filter(({ name, on }) => on === 'air' && /^month-(?:lights|bunting)-[\d-]+$/.test(name))
    const postsIn = (id: RoomId) => places[id].sprites.filter(({ name }) => /lamp(?!.*(?:lit|glow|glass|gull))/.test(name)).map(({ x }) => x)

    // 2. Do one thing: look for a lamp post by each end
    const loose = strings.filter(({ id, left, right }) => [left, right].some(end => !postsIn(id).some(post => Math.abs(post + 8 - end) <= 10)))

    // 3. Check: none of them ends in mid air
    expect(strings.length).toBeGreaterThanOrEqual(6)
    expect(loose.map(said)).toEqual([])
  })

  it('hangs a web under the eaves, where a spider would', () => {
    // 1. Set up: how far down each building in the row the gutter is, by where its roof ends
    const webs = seen().filter(({ name }) => name === 'month-web')

    // 2. Do one thing: look at the two on the harbour buildings, whose gutters are 61 and 64 down
    const onRoofs = webs.filter(({ id, top }) => id === 'harbour' && top < 64)

    // 3. Check: there are webs, and none of them is on the tiles
    expect(webs.length).toBeGreaterThanOrEqual(5)
    expect(onRoofs.map(said)).toEqual([])
  })

  it('hangs what goes on your own shop in front of it, because that one is not painted into the street', () => {
    // 1. Set up: the front of the shop, and what is drawn behind anybody walking past
    const shop = places.street.sprites.find(({ name }) => name === 'shop')!
    const inMonth = (month: Month) => thingsFor('street', dressed('street', month)).filter(({ x, on }) => on === 'wall' && x >= shop.x && x < shop.x + 104)

    // 2. Do one thing: look at the front of it in December and in January
    const [bulbs, icicles] = (['December', 'January'] as const).map(inMonth)

    // 3. Check: bulbs and then icicles, both drawn after the shop is
    expect([bulbs!.length, icicles!.length]).toEqual([1, 1])
    expect([...bulbs!, ...icicles!].every(({ layer, feet }) => !layer && feet > shop.feet)).toBe(true)
  })
})

describe('what the cold months do to what is there all year', () => {
  it('has rain and snow on your own windows, and nothing on them on a dry day', () => {
    // 1. Set up: your bedroom and your kitchen, and how each is painted on a day of each kind in October
    const painted = (weather: Weather) => ([['bedroom', paintRoom], ['kitchen', paintKitchen]] as const).map(([id, paint]) => strokesOf(dressed(id, 'October', weather), paint))

    // 2. Do one thing: look at both on a dry day, in the wind, in rain, in snow and in fog
    const [dry, wind, rain, snow, fog] = (['dry', 'wind', 'rain', 'snow', 'fog'] as const).map(painted)

    // 3. Check: the wind does not show, and each of the others does, in both rooms
    expect(wind).toEqual(dry)
    for (const room of [0, 1])
      expect(new Set([dry, rain, snow, fog].map(looks => looks![room])).size).toBe(4)
  })

  it('has sunflowers part of the way up in June, in bud, and out in July', () => {
    // 1. Set up: how each is painted, and how many of its strokes are petals
    const look = (month: Month) => lookOf('allotments', 'sunflowers', dressed('allotments', month))
    const petals = (month: Month) => look(month).split('\n').filter(stroke => stroke.startsWith('#FFE08A')).length

    // 2. Do one thing: look at them in February, in June and in July
    const [february, june, july] = (['February', 'June', 'July'] as const).map(month => ({ shape: shapeOf(look(month)), petals: petals(month) }))

    // 3. Check: canes, then nearly twice as much to draw with no petals on it, and then the flowers
    expect(june!.shape.length).toBeGreaterThan(february!.shape.length * 1.9)
    expect([february, june].map(flowers => flowers!.petals)).toEqual([0, 0])
    expect(july!.petals).toBeGreaterThan(0)
  })

  it('shuts up the café table and lets the sea have the sandcastle from November to February, and both say so', () => {
    // 1. Set up: the two of them, in every month
    const THINGS = ['cafe-table', 'sandcastle'] as const
    const wordsFor = (thing: string, month: Month) => press(village, { ...save, day: MONTHS.indexOf(month) * 7 + 3 }, { thing: rooms.street.things.find(({ id }) => id === thing)! }, 0).says[0]!.words

    // 2. Do one thing: look at each, and read what it says
    const changed = THINGS.map(name => MONTHS.filter(month => shapeOf(lookOf('street', name, dressed('street', month))) !== shapeOf(lookOf('street', name, dressed('street', 'May')))))
    const saidOtherwise = THINGS.map(name => MONTHS.filter(month => wordsFor(name, month) !== wordsFor(name, 'May')))

    // 3. Check: the cold months for both, in the picture and in the words
    const cold = MONTHS.filter(isTooColdToSitOut)
    expect(changed).toEqual([cold, cold])
    expect(saidOtherwise).toEqual([cold, cold])
  })

  it('has snow on the roof of the signal box, like every other roof', () => {
    // 1. Set up: the box, and how much white goes on it
    const whiteOn = (month: Month, weather: Weather) => lookOf('station', 'signal-box', dressed('station', month, weather)).split('\n').filter(stroke => stroke.startsWith('#FFFFFF')).length

    // 2. Do one thing: look at it in May, and on a snowy day in January
    const [may, january] = [whiteOn('May', 'dry'), whiteOn('January', 'snow')]

    // 3. Check: a good deal more of it in January
    expect(january).toBeGreaterThan(may + 60)
  })

  it('takes the parasol on the map in from November to February, and leaves the rest of the beach', () => {
    // 1. Set up: the beach by itself, small enough to go on the map
    const beachIn = (month: Month) => strokesOf(dressed('street', month), () => picture(48, 48, brush => paintBeach(brush, 12, 24))).length

    // 2. Do one thing: see how much there is to draw in every month
    const drawn = MONTHS.map(month => ({ month, much: beachIn(month) }))
    const most = Math.max(...drawn.map(({ much }) => much))

    // 3. Check: less in the cold months and in no others, and never nothing
    expect(drawn.filter(({ much }) => much < most).map(({ month }) => month)).toEqual(MONTHS.filter(isTooColdToSitOut))
    expect(drawn.every(({ much }) => much > 0)).toBe(true)
  })

  it('is the same month on the map, down the line on it and on the title page as it is outside, white over when it snows', () => {
    // 1. Set up: all three pictures, in the dry in May and in October, and in the snow in December
    const LOOK = { open: ['home'] as AreaId[], here: 'home' as const, hasTram: true, hasClock: true, isLit: true, hasBeach: true }
    const pictures = [
      (dress: Dress) => mapUrl({ ...LOOK, dress }),
      (dress: Dress) => stripUrl({ id: 'much-rattling', hasBeen: true, isHere: true, dress }),
      (dress: Dress) => wearing(dress, () => paintTitle(195, 422, { isLit: true })),
    ]
    const GRASS = '#79C267'
    const whiteIn = (strokes: string) => strokes.split('\n').filter(stroke => stroke.startsWith(SNOW.top)).length

    // 2. Do one thing: paint each of them on each day
    const painted = pictures.map(painting => ([['May', 'dry'], ['October', 'dry'], ['December', 'snow']] as const).map(([month, weather]) => strokesOf(dressed('street', month, weather), () => painting(dressed('street', month, weather)))))

    // 3. Check: green only in May, another colour in October, and a good deal of white in December
    for (const [may, october, december] of painted) {
      expect([may, october, december].map(strokes => strokes!.includes(GRASS))).toEqual([true, false, false])
      expect(whiteIn(december!)).toBeGreaterThan(whiteIn(october!) + 40)
    }
  })
})
