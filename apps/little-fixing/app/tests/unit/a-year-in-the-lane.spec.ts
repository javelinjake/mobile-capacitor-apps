import type { Month, RoomId, Weather } from '@ld/little-fixing-core'
import type { Dress } from '@/world/art/kit/months'
import { MONTHS, rooms, weatherOn } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { soundUnder } from '@/lib/sound/weather'
import { leaningOf } from '@/world/air/lean'
import { outThere, SNOW, wearing } from '@/world/art/kit/months'
import { paintCountry } from '@/world/art/railcar/country'
import { dressOf } from '@/world/dress'
import { places } from '@/world/places'
import { onItsDay } from '@/world/still'
import { standInCanvas } from './canvas'

/** What the year does to the village at the other end of the line, and to the way there. */

const start = newGame(1).save
const dressed = (id: RoomId, month: Month, weather: Weather = 'dry'): Dress => ({ ...dressOf(id, start), month, weather, day: 3 })
/** Every colour that something is painted with, in order. */
function coloursOf(dress: Dress, painting: () => unknown): string[] {
  const colours: string[] = []
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
    const kept: Record<string | symbol, unknown> = { fillRect: () => void colours.push(String(kept.fillStyle)) }
    return new Proxy(kept, { get: (_, name) => name in kept ? kept[name] : () => ({ data: [] }) }) as never
  })
  wearing(dress, painting)
  return colours
}
function dayIn(month: Month, weather: Weather) {
  const first = MONTHS.indexOf(month) * 7 + 1
  // A year is eighty-four days, and it is a different one every year.
  return Array.from({ length: 700 }, (_, index) => first + Math.floor(index / 7) * 84 + index % 7).map(day => ({ ...start, day })).find(one => weatherOn(one) === weather)!
}

beforeEach(() => standInCanvas())
afterEach(() => void vi.restoreAllMocks())

describe('a year in the lane', () => {
  it('has rain on the tea room’s tiles, on the tower’s slates and on the railcar’s tin', () => {
    // 1. Set up: the three with a roof, and the lane itself
    const under: RoomId[] = ['tea-room', 'clock-tower', 'railcar', 'much-rattling']

    // 2. Do one thing: let it rain on all of them
    const rain = under.map(room => Object.keys(soundUnder(room, rooms[room].area, { month: 'June', weather: 'rain' }).loops).filter(name => name.startsWith('rain')))

    // 3. Check: each has its own roof, and there is nothing over the lane
    expect(rain).toEqual([['rain-tiles'], ['rain-slates'], ['rain-tin'], ['rain']])
  })

  it('never moves the socks, however hard it blows, because there are five pegs to each', () => {
    // 1. Set up: a windy day in March, in the lane and on the hill at home
    const windy = (['much-rattling', 'observatory'] as const).map(id => [id, dressed(id, 'March', 'wind')] as const)

    // 2. Do one thing: ask how far the washing leans at each
    const [socks, sheets] = windy.map(([id, dress]) => leaningOf(id, { name: 'washing' }, dress))

    // 3. Check: Ida’s goes over, and Hilda’s does not know there is a wind
    expect(socks).toBeNull()
    expect(sheets).not.toBeNull()
  })

  it('has a field on the way there that is ripe, cut, dug and coming up again', () => {
    // 1. Set up: a month of each, and the two colours that are only ever corn: ripe, and cut
    const inMonth = (month: Month, weather?: Weather) => coloursOf(dressed('railcar', month, weather), () => outThere(paintCountry))
    const has = (colours: string[]) => ['#D9C46A', '#D6BF84'].filter(colour => colours.includes(colour))

    // 2. Do one thing: go past it in July, October, November and April, and in January in the snow
    const [july, october, november, april] = (['July', 'October', 'November', 'April'] as const).map(month => inMonth(month))
    const white = inMonth('January', 'snow')

    // 3. Check: one after another and no two the same, and nothing but snow under the snow
    expect([july, october, november, april].map(colours => has(colours!))).toEqual([['#D9C46A'], ['#D6BF84'], [], []])
    expect(new Set([july, october, november, april].map(colours => colours!.join())).size).toBe(4)
    expect(has(white)).toEqual([])
    expect(white.filter(colour => colour === SNOW.top).length).toBeGreaterThan(november!.filter(colour => colour === SNOW.top).length + 50)
  })

  it('has the snow outside the railcar’s windows and not on Arthur', () => {
    // 1. Set up: a snowy day, and what is drawn in the railcar, in order
    const { sprites } = places.railcar
    const names = sprites.map(({ name }) => name)
    const moment = { save: dayIn('January', 'snow'), now: 0, isCalm: false, lamps: 1, you: { x: 0, y: 0 } }

    // 2. Do one thing: see what is falling
    const falling = sprites.filter(({ name }) => name.startsWith('weather-'))
    const looks = falling.map(({ now }) => now!(moment))

    // 3. Check: snow, and every flake is behind the inside of the railcar and in front of the fields
    expect(looks.length).toBeGreaterThan(0)
    expect(new Set(looks)).toEqual(new Set(['snow']))
    expect(falling.every(({ name }) => names.indexOf(name) < names.indexOf('inside') && names.indexOf(name) > names.indexOf('country-0'))).toBe(true)
  })

  it('has its lights up in the pictures of it as well, on the day the picture is of', () => {
    // 1. Set up: the lane on a day in May and on one in December
    const [may, december] = [dayIn('May', 'dry'), dayIn('December', 'dry')].map(save => onItsDay('much-rattling', places['much-rattling'], save))

    // 2. Do one thing: see what stands about in each
    const [plain, dressedUp] = [may!, december!].map(({ sprites }) => sprites.map(({ name }) => name).filter(name => name.startsWith('month-')))

    // 3. Check: nothing in May, and in December the tree and every string of lights that is in the lane itself
    expect(plain).toEqual([])
    expect(dressedUp!.length).toBeGreaterThan(5)
    expect(december!.sprites.length).toBe(places['much-rattling'].sprites.length + dressedUp!.length)
  })
})
