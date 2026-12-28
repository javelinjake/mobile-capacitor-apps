import type { Month, RoomId, Weather } from '@ld/little-fixing-core'
import type { Dress } from '@/world/art/kit/months'
import type { Sprite } from '@/world/places/types'
import { MONTHS, rooms, village } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { wearing } from '@/world/art/kit/months'
import { dressOf, KEPT, paintedFor, SHELTERED } from '@/world/dress'
import { thingsFor } from '@/world/months'
import { places } from '@/world/places'
import { standInCanvas } from './canvas'

/** What the side quests leave in the village, on every kind of day there is. */

const start = newGame(1).save
const dressed = (id: RoomId, month: Month, weather: Weather = 'dry'): Dress => ({ ...dressOf(id, start), month, weather, day: 3 })
const everywhere = Object.keys(places) as RoomId[]
const questSprites = everywhere.flatMap(room => places[room].sprites.filter(({ name }) => name.startsWith('quest-')).map(sprite => ({ room, sprite })))
const paintLook = ({ looks }: Sprite, look: string) => typeof looks === 'function' ? looks(look) : looks[look]!()

/** Every colour that goes into painting it, in order, on one kind of day. */
function colours(room: RoomId, name: string, look: string, month: Month, weather?: Weather): string[] {
  const used: string[] = []
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
    const kept: Record<string | symbol, unknown> = { fillRect: () => void used.push(String(kept.fillStyle)) }
    const other = (called: string | symbol) => () => {
      used.push(String(called))
      return { data: [] }
    }
    return new Proxy(kept, { get: (_, called) => called in kept ? kept[called] : other(called) }) as never
  })
  const sprite = places[room].sprites.find(one => one.name === name)!
  const dress = dressed(room, month, weather)
  wearing(dress, () => paintedFor(dress, room, sprite, () => paintLook(sprite, look)))
  return used
}
const isTheSame = (room: RoomId, name: string, look: string) => JSON.stringify(colours(room, name, look, 'May')) === JSON.stringify(colours(room, name, look, 'October'))

beforeEach(() => standInCanvas())
afterEach(() => void vi.restoreAllMocks())

describe('what the side quests leave out of doors', () => {
  it('stays the colour it was painted, and the turf round the letters turns with the rest of the grass', () => {
    // 1. Set up: a book, a sign, a bottle and a marrow with green in them, and the platform’s letters on their bit of turf
    const painted = [['street', 'quest-box-of-books', 'plain'], ['street', 'quest-swap-shelf-lane', 'gate/0'], ['street', 'quest-ticket-punch', 'tram'], ['street', 'quest-message-bottle', 'plain'], ['harbour', 'quest-mags-bottle', 'keep'], ['allotments', 'quest-judging-table', 'inch']] as const

    // 2. Do one thing: go from May to October
    const turned = painted.filter(([room, name, look]) => !isTheSame(room, name, look))

    // 3. Check: only the grass has turned
    expect(turned).toEqual([])
    expect(isTheSame('station', 'quest-white-stones', 'hello')).toBe(false)
  })

  it('has ice on the harbour steps only while there is ice, however long Noor waits', () => {
    // 1. Set up: how much of the drawing is there with the steps still to do
    const strokes = (month: Month, weather?: Weather) => colours('harbour', 'quest-harbour-steps', 'broken', month, weather).length

    // 2. Do one thing: look in January, in July, in January’s rain, and on a snowy day in December
    const [january, july, rain, snow] = [strokes('January'), strokes('July'), strokes('January', 'rain'), strokes('December', 'snow')]

    // 3. Check: ice in the cold, and only the little signs otherwise
    expect(january).toBeGreaterThan(july + 20)
    expect(rain).toBe(july)
    expect(snow).toBe(january)
  })

  it('has snow on it where it would lie, and not on the gull', () => {
    // 1. Set up: a snowy day
    const hasSnow = (room: RoomId, name: string, look = 'plain') => colours(room, name, look, 'December', 'snow').includes('getImageData')

    // 2. Do one thing: look at the box of books, the sledge, the grips on the steps and the gull
    const seen = [hasSnow('street', 'quest-box-of-books'), hasSnow('street', 'quest-sledge', 'fast'), hasSnow('harbour', 'quest-harbour-steps', 'fish'), hasSnow('harbour', 'quest-gull-at-work')]

    // 3. Check: on the first two, swept off the steps, and the gull has shaken it off
    expect(seen).toEqual([true, true, false, false])
  })

  it('never has something from the month standing on top of it', () => {
    // 1. Set up: the tiles each of their things takes up on its map, and whatever stands on the ground in each month
    const taken = village.quests.list.flatMap(({ things }) => things.map(({ id, room }) => ({ id, room: room as RoomId, tiles: rooms[room as RoomId].things.find(thing => thing.id === id)!.at })))

    // 2. Do one thing: look for one standing where another stands, a little in from each side
    const inTheWay = MONTHS.flatMap(month => taken.flatMap(({ id, room, tiles }) => thingsFor(room, dressed(room, month)).filter(({ on }) => on === 'ground').filter((thing) => {
      const { width } = wearing(dressed(room, month), () => paintLook(thing, Object.keys(thing.looks)[0] ?? '0'))
      return tiles.some(({ x, y }) => Math.floor((thing.feet - 3) / 16) === y && thing.x + width * 0.25 < (x + 1) * 16 && thing.x + width * 0.75 > x * 16)
    }).map(({ sheet }) => `${sheet} on ${id} in ${month}`)))

    // 3. Check: there is none, and there is only one sledge to look at in the high street in January
    expect(taken.length).toBeGreaterThan(19)
    expect(inTheWay).toEqual([])
    expect(thingsFor('street', dressed('street', 'January')).map(({ sheet }) => sheet)).not.toContain('month-sledge')
  })

  it('is spelled right wherever it is said to stay green or to be out of the snow', () => {
    // 1. Set up: the two lists of what takes no notice of the month
    const listed = [KEPT, SHELTERED].flatMap(list => Object.entries(list).flatMap(([room, names]) => names.filter(name => name.startsWith('quest-')).map(name => `${room} ${name}`)))

    // 2. Do one thing: look for each of them in its place
    const lost = listed.filter(name => !questSprites.some(({ room, sprite }) => `${room} ${sprite.name}` === name))

    // 3. Check: they are all there
    expect(listed.length).toBeGreaterThan(5)
    expect(lost).toEqual([])
  })
})
