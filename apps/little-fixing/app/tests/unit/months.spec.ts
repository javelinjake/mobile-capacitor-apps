import type { Month, RoomId, Save, Weather } from '@ld/little-fixing-core'
import type { Dress } from '@/world/art/kit/months'
import type { Moment, Place } from '@/world/places/types'
import { isFree, lightAt, MONTHS, rooms, village, weatherOn } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { LEANS } from '@/world/air/lean'
import { icon, ICONS } from '@/world/art/icons'
import { dyeOf, outThere, SNOW, wearing } from '@/world/art/kit/months'
import { paintOutside } from '@/world/art/lighthouse/outside'
import { paintKite } from '@/world/art/months/spring'
import { paintNightSky } from '@/world/art/tram/hills'
import { paintVillage } from '@/world/art/tram/village'
import { dressOf, isSameDress, KEPT, paintedFor, SHELTERED } from '@/world/dress'
import { spritesFor, thingsFor } from '@/world/months'
import { places } from '@/world/places'
import { setStage } from '@/world/stage'
import { standInCanvas } from './canvas'
import beforeMonths from './may.txt?raw'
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

/** Every stroke that goes into painting something, colour and all, and where each picture in it is put. */
function strokesOf(dress: Dress, painting: () => unknown): string {
  const strokes: string[] = []
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
    const kept: Record<string | symbol, unknown> = { fillRect: (...where: number[]) => void strokes.push(`${String(kept.fillStyle)} ${where.join()}`) }
    const other = (name: string | symbol) => (...given: unknown[]) => {
      strokes.push(`${String(name)} ${given.filter(one => typeof one === 'number').join()}`)
      return { data: [] }
    }
    return new Proxy(kept, { get: (_, name) => name in kept ? kept[name] : other(name) }) as never
  })
  wearing(dress, painting)
  return strokes.join('\n')
}

/** A painting as one number, in eight letters. Move one stroke of it and the number is another one. */
const squeezed = (painting: string) => [...painting].reduce((sum, letter) => Math.imul(sum ^ letter.charCodeAt(0), 16_777_619) >>> 0, 2_166_136_261).toString(16).padStart(8, '0')

/** What each place and each thing in it is painted with on a dry day in May, a line each. */
function asInMay(): string[] {
  return everywhere.flatMap(([id, place]) => {
    const dress = dressed(id, 'May')
    const things = spritesFor(id, place.sprites, dress).map((sprite) => {
      const { name, x, feet, layer = 'standing', looks, now } = sprite
      const shown = typeof looks !== 'function' ? Object.keys(looks) : [start, done].flatMap(save => [0, 0.5, 1, 2, 4].flatMap(when => now?.(at(when, false, save)) ?? []))
      const painted = [...new Set(shown)].map(look => strokesOf(dress, () => paintedFor(dress, id, sprite, () => typeof looks === 'function' ? looks(look) : looks[look]!())))
      return `${id} ${name} ${squeezed([x, feet, layer, ...painted].join())}`
    })
    return [`${id} ground ${squeezed(strokesOf(dress, place.paint))}`, ...place.paintLit ? [`${id} lit ${squeezed(strokesOf(dress, place.paintLit))}`] : [], ...things]
  })
}
const nameIn = (line: string) => line.slice(0, line.lastIndexOf(' '))

beforeEach(() => standInCanvas())
afterEach(() => void vi.restoreAllMocks())

describe('what a month does to a place', () => {
  it('leaves a dry day in May exactly as it was drawn', async () => {
    // 1. Set up: the list of what every place and thing was painted with before there were any months. What has been drawn
    // since is not on it. If something on it has been changed on purpose, run this file with `-u`.
    const before = new Set(beforeMonths.trim().split('\n').map(nameIn))

    // 2. Do one thing: paint them all for May
    const inMay = asInMay()

    // 3. Check: not one stroke is different, nothing has moved, nothing has been put out, and nothing is away
    expect(before.size).toBeGreaterThan(400)
    await expect(`${inMay.filter(line => before.has(nameIn(line))).join('\n')}\n`).toMatchFileSnapshot('./may.txt')
    expect(everywhere.filter(([id, { sprites }]) => dyeOf(dressed(id, 'May')) !== null || spritesFor(id, sprites, dressed(id, 'May')).length !== sprites.length)).toEqual([])
  })

  // A place at a time, because painting one twelve times over is slow, and there are more of them with every village.
  it.each(outdoors)('makes %s look different in each of the twelve', (id) => {
    // 1. Set up: one place outdoors, dressed for every month of the year
    const year = MONTHS.map(month => dressed(id, month))

    // 2. Do one thing: paint it twelve times
    const paintings = year.map(room => strokesOf(room, places[id].paint))

    // 3. Check: no two months are painted the same
    expect(new Set(paintings).size).toBe(MONTHS.length)
  })

  it('gives every month colours of its own, in more than six places outdoors', () => {
    // 1. Set up: the high street, dressed for every month of the year
    const year = MONTHS.map(month => dressed('street', month))

    // 2. Do one thing: look at what each month does to its colours
    const colours = year.map(room => JSON.stringify([...dyeOf(room) ?? []]))

    // 3. Check: no two months have the same ones, and none of the places outdoors has been left out of the list
    expect(new Set(colours).size).toBe(MONTHS.length)
    expect(outdoors.length).toBeGreaterThan(6)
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

  it('never changes the colour of a print, whichever month you see it in first', () => {
    // 1. Set up: a tomato, which has a green stalk, that nobody has seen before
    const seenFirstIn = (month: Month) => strokesOf(dressed('allotments', month), () => icon(`tomatoes-seen-in-${month}`))
    ICONS['tomatoes-seen-in-May'] = ICONS['tomatoes-seen-in-October'] = ['GGLg']

    // 2. Do one thing: see it for the first time outdoors in October, and in May
    const [october, may] = [seenFirstIn('October'), seenFirstIn('May')]
    delete ICONS['tomatoes-seen-in-May']
    delete ICONS['tomatoes-seen-in-October']

    // 3. Check: painted, and in the same greens
    expect(october).toContain('#48B06E')
    expect(october).toBe(may)
  })

  it('leaves the green tape on a parcel green, whatever it has done to the grass', () => {
    // 1. Set up: one parcel from the van, on the step in May, in October and in January
    const parcel = places.garden.sprites.find(({ name }) => name === 'parcel')!
    const paintedIn = (month: Month) => {
      const dress = dressed('garden', month)
      return strokesOf(dress, () => paintedFor(dress, 'garden', parcel, () => (parcel.looks as (look: string) => HTMLCanvasElement)('1')))
    }

    // 2. Do one thing: look at it in each
    const [may, october, january] = (['May', 'October', 'January'] as const).map(paintedIn)

    // 3. Check: the very same parcel, tape and all, with January’s frost lying on top
    expect(may).toContain('#48B06E')
    expect(october).toBe(may)
    expect(january!.startsWith(may!)).toBe(true)
    expect(january).not.toBe(may)
  })

  it('has no patch of sun, no moon and no stars under cloud', () => {
    // 1. Set up: everything in the village that is only there because the sky is clear, and the two views with the sky painted in
    const IN_THE_SKY = ['sun', 'sunbeam', 'sunbeams', 'motes', 'long-shadows', 'moon', 'moonlight', 'stars', 'falling-star']
    const seenIn = (weather: Weather) => everywhere.flatMap(([id, { sprites }]) => spritesFor(id, sprites, dressed(id, 'October', weather)).filter(({ name }) => IN_THE_SKY.includes(name)).map(({ name }) => `${id} ${name}`))
    const nightIn = (weather: Weather) => [strokesOf(dressed('lighthouse', 'October', weather), () => paintOutside('night')), strokesOf(dressed('tram', 'October', weather), paintNightSky)].map(sky => sky.split('\n').filter(stroke => stroke.startsWith('#FFFFFF')).length)

    // 2. Do one thing: look in the dry, and then in the rain, the fog and the snow
    const [dry, wind, rain, fog, snow] = (['dry', 'wind', 'rain', 'fog', 'snow'] as const).map(weather => ({ seen: seenIn(weather), stars: nightIn(weather) }))

    // 3. Check: all of it on a clear day, wind or no wind, and none of it when there is cloud all over the sky
    expect(dry!.seen).toEqual(expect.arrayContaining(['cafe sun', 'bedroom sunbeam', 'harbour moon', 'pier moon', 'dome stars', 'observatory falling-star']))
    expect(wind!.seen).toEqual(dry!.seen)
    expect(dry!.stars.every(count => count > 10)).toBe(true)
    expect([rain, fog, snow].map(one => one!.seen)).toEqual([[], [], []])
    expect([rain, fog].map(one => one!.stars)).toEqual([[0, 0], [0, 0]])
  })

  it('goes past the tram windows as well, and stays on the other side of the glass', () => {
    // 1. Set up: what is outside the tram, in the order it is drawn, and how far the snow has got after a second
    const { sprites } = places.tram
    const names = sprites.map(({ name }) => name)
    const falling = sprites.find(({ name }) => name === 'weather-near')!
    const dayWith = (weather: Weather) => Array.from({ length: 84 }, (_, index) => ({ ...start, day: index + 1 })).find(one => weatherOn(one) === weather)!
    const moment = (weather: Weather, now: number, isCalm = false) => at(now, isCalm, dayWith(weather))

    // 2. Do one thing: look out in the dry, the rain and the snow, and at the village with snow on it
    const seen = (['dry', 'rain', 'snow'] as const).map(weather => falling.now!(moment(weather, 0)))
    const [bare, white] = (['dry', 'snow'] as const).map(weather => strokesOf(dressed('tram', 'December', weather), () => outThere(paintVillage)))

    // 3. Check: it falls, unless things are to be calm, it lies on the roofs, and nobody inside gets wet
    expect(seen).toEqual([null, 'rain', 'snow'])
    expect(falling.at!(moment('snow', 1))).not.toEqual(falling.at!(moment('snow', 0)))
    expect(falling.at!(moment('snow', 1, true))).toEqual(falling.at!(moment('snow', 0, true)))
    expect(white!.split(SNOW.top).length).toBeGreaterThan(bare!.split(SNOW.top).length + 100)
    expect(names.indexOf('weather-near')).toBeLessThan(names.indexOf('inside'))
  })

  it('has lamplight in the puddles only while there are puddles', () => {
    // 1. Set up: how many of them on the high street have a lamp in them
    const litIn = (month: Month, weather: Weather) => spritesFor('street', places.street.sprites, dressed('street', month, weather)).filter(({ name }) => name.startsWith('puddle-lit-')).length

    // 2. Do one thing: look on a dry night in May and in July, and once it has rained in July
    const [may, july, wet] = [litIn('May', 'dry'), litIn('July', 'dry'), litIn('July', 'rain')]

    // 3. Check: high summer has dried them up, until the rain comes back
    expect(may).toBeGreaterThan(5)
    expect(july).toBe(0)
    expect(wet).toBe(may)
  })

  it('keeps the kite, the heat and the ice in when it is not the weather for them', () => {
    // 1. Set up: which of the three are out in each weather, in the places outdoors and in the view from the lighthouse
    const FUSSY = { 'month-kite': 'March', 'month-heat': 'July', 'month-ice': 'February' } as const
    const outIn = (weather: Weather) => Object.entries(FUSSY).filter(([sheet, month]) => outdoors.some(id => thingsFor(id, dressed(id, month, weather)).some(thing => thing.sheet.startsWith(sheet)))).map(([sheet]) => sheet)
    const isKiteInView = (weather: Weather) => {
      const dress = dressed('lighthouse', 'March', weather)
      return strokesOf(dress, () => paintOutside('day')).includes(strokesOf(dress, () => paintKite(0)))
    }

    // 2. Do one thing: look on a day of each kind
    const [dry, wind, rain, fog, snow] = (['dry', 'wind', 'rain', 'fog', 'snow'] as const).map(outIn)

    // 3. Check: all three on a dry day, no shimmer in a wind, and nobody is flying a kite in the rain
    expect(dry).toEqual(['month-kite', 'month-heat', 'month-ice'])
    expect(wind).toEqual(['month-kite', 'month-ice'])
    expect([rain, fog, snow]).toEqual([[], ['month-ice'], []])
    expect((['dry', 'wind', 'rain', 'fog', 'snow'] as const).filter(isKiteInView)).toEqual(['dry', 'wind'])
  })

  it('has no heat over the road once it is dark', () => {
    // 1. Set up: the heat on the high street in July
    const heat = thingsFor('street', dressed('street', 'July')).filter(({ sheet }) => sheet === 'month-heat')

    // 2. Do one thing: look at noon, and with the lamps lit
    const [noon, night] = [0, 1].map(lamps => heat.filter(({ now }) => now!({ ...at(), lamps }) !== null).length)

    // 3. Check: all of it at noon, and none after dark
    expect(noon).toBe(3)
    expect(night).toBe(0)
  })

  it('leaves snow on what is out in it, and on nothing with a roof over it', () => {
    // 1. Set up: a snowy day, and whether snow is put along the top of a thing once it is painted
    const hasSnowOn = (id: RoomId, name: string) => {
      const dress = dressed(id, 'December', 'snow')
      const sprite = places[id].sprites.find(one => one.name === name)!
      const look = () => typeof sprite.looks === 'function' ? sprite.looks('') : Object.values(sprite.looks)[0]!()
      return strokesOf(dress, () => paintedFor(dress, id, sprite, look)).includes('getImageData')
    }

    // 2. Do one thing: look at a tub, the letterbox and the cat in the street, and at the kitchen table
    const [tub, letterbox, cat, table] = [hasSnowOn('street', 'tub-steps'), hasSnowOn('street', 'letterbox'), hasSnowOn('street', 'cat'), hasSnowOn('kitchen', 'table')]

    // 3. Check: only the tub is out in it
    expect([tub, letterbox, cat, table]).toEqual([true, false, false, false])
  })

  it('leaves alone what is only painted green', () => {
    // 1. Set up: the hosepipe and the beans at the allotments, and what each is painted with
    const paintedIn = (name: string, month: Month) => {
      const sprite = places.allotments.sprites.find(one => one.name === name)!
      const dress = dressed('allotments', month)
      return strokesOf(dress, () => paintedFor(dress, 'allotments', sprite, () => typeof sprite.looks === 'function' ? sprite.looks('') : Object.values(sprite.looks)[0]!()))
    }

    // 2. Do one thing: go from May to August
    const [hose, beans] = ['hose', 'beans'].map(name => paintedIn(name, 'May') === paintedIn(name, 'August'))

    // 3. Check: the hose has not turned, and the beans have
    expect(hose).toBe(true)
    expect(beans).toBe(false)
  })

  it('has bare earth in every tub that somebody says is empty', () => {
    // 1. Set up: the tubs there are words about, and whether there is anything green in one
    const TUBS = [['street', 'tub-steps'], ['street', 'tub-stop'], ['pier', 'tub'], ['station', 'geraniums'], ['harbour', 'flower-boat'], ['much-rattling', 'window-box']] as const
    const isGreen = (stroke: string) => {
      const [red, green, blue] = [1, 3, 5].map(at => Number.parseInt(stroke.slice(at, at + 2), 16)) as [number, number, number]
      return stroke.startsWith('#') && green > red + 8 && green > blue + 8
    }
    const greenIn = (month: Month) => TUBS.filter(([id, name]) => {
      const { looks } = places[id].sprites.find(sprite => sprite.name === name)!
      return strokesOf(dressed(id, month), () => typeof looks === 'function' ? looks('') : Object.values(looks)[0]!()).split('\n').some(isGreen)
    }).map(([, name]) => name)

    // 2. Do one thing: look at them all in January, in March and in May
    const [january, march, may] = [greenIn('January'), greenIn('March'), greenIn('May')]

    // 3. Check: nothing in January, all but the geraniums in March, and the lot in May
    expect(january).toEqual([])
    expect(march).toEqual(['tub-steps', 'tub-stop', 'tub'])
    expect(may).toEqual(TUBS.map(([, name]) => name))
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
    const noon = lightAt(12 * 60, 'May')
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

describe('fitz’s maize', () => {
  it('is up in any month he could have planted it: knee high, over your head, the colour of toast, and under a jam jar', () => {
    // 1. Set up: a month of each, with the maize in
    const months = (['June', 'August', 'October', 'January'] as const).map(month => dressed('allotments', month))
    const { looks } = places.allotments.sprites.find(({ name }) => name === 'maize')!

    // 2. Do one thing: paint it in each
    const painted = months.map(dress => strokesOf(dress, (looks as Record<string, () => unknown>).plain!))

    // 3. Check: there is something there in all of them, and no two are the same
    expect(painted.filter(strokes => strokes.length > 0)).toHaveLength(4)
    expect(new Set(painted).size).toBe(4)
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

  it('paints a place again whenever anything in it is bigger or smaller than it was yesterday', () => {
    // 1. Set up: what everything a month brings is painted with, on each of its seven days
    const paintedOn = (id: RoomId, month: Month, day: number) => {
      const dress = { ...dressed(id, month), day }
      return strokesOf(dress, () => thingsFor(id, dress).forEach(thing => paintedFor(dress, id, thing, () => typeof thing.looks === 'function' ? thing.looks('0') : Object.values(thing.looks)[0]!())))
    }
    const changes = (id: RoomId, month: Month) => new Set([1, 2, 3, 4, 5, 6, 7].map(day => paintedOn(id, month, day))).size > 1

    // 2. Do one thing: find the months when something changes from one day to the next
    const growing = MONTHS.filter(month => outdoors.some(id => changes(id, month)))
    const repainted = MONTHS.filter(month => !isSameDress({ ...dressed('street', month), day: 2 }, { ...dressed('street', month), day: 3 }))

    // 3. Check: the bonfire goes up in November and the snowman goes down in January, and only those are painted day by day
    expect(growing).toEqual(['November', 'January'])
    expect(repainted).toEqual(growing)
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
