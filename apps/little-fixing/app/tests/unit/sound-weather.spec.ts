import type { RoomId } from '@ld/little-fixing-core'
import type { Sky } from '@/lib/sound/weather'
import { MONTHS, rooms, WEATHERS } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSound } from '@/lib/sound'
import { soundOf } from '@/lib/sound/places'
import { ROOFS } from '@/lib/sound/rain'
import { soundUnder } from '@/lib/sound/weather'
import { fakeAudio } from './fake-audio'
import { recordLoop } from './sound-studio'

const FAIR: Sky = { month: 'May', weather: 'dry' }
const RAIN: Sky = { month: 'May', weather: 'rain' }
const under = (room: RoomId, sky: Sky) => soundUnder(room, rooms[room].area, sky)
const loops = (room: RoomId, sky: Sky) => under(room, sky).loops
const loudness = (sound: Partial<Record<string, number>>) => Object.values(sound).reduce<number>((sum, level) => sum + level!, 0)

/** How bright a sound is: how often it crosses from one side to the other, which goes up with its pitch. */
const crossings = (samples: Float32Array) => samples.reduce((count, sample, index) => count + Number(index > 0 && (sample < 0) !== (samples[index - 1]! < 0)), 0) / samples.length

describe('the sound of the sky', () => {
  it('leaves a dry day in May as it was', () => {
    // 1. Set up: every room there is
    const all = Object.values(rooms)

    // 2. Do one thing: listen to each on a dry day in May
    const heard = all.map(({ id, area }) => soundUnder(id, area, FAIR))

    // 3. Check: what the place sounds like, and nothing added
    expect(heard).toEqual(all.map(({ id, area }) => soundOf(id, area)))
  })

  it('is the very same sound the second time, so nothing starts again', () => {
    // 1. Set up: the station in the rain
    const first = under('station', RAIN)

    // 2. Do one thing: go out and come back in
    under('garden', RAIN)
    const second = under('station', { ...RAIN })

    // 3. Check: the same object, which is how the player knows to leave it running
    expect(second).toBe(first)
  })

  it('has rain on four kinds of roof, and none of them sounds like another', () => {
    // 1. Set up: somewhere under each
    const places: RoomId[] = ['kitchen', 'flats', 'works', 'lens-room']

    // 2. Do one thing: stand in each while it rains, and listen to the roof
    const roofs = places.map(room => Object.keys(loops(room, RAIN)).find(name => name.startsWith('rain-')))
    const bright = ROOFS.map(roof => crossings(recordLoop(`rain-${roof}`)))

    // 3. Check: tiles, slates, tin and glass, and each a good deal brighter or duller than the next
    expect(roofs).toEqual(['rain-tiles', 'rain-slates', 'rain-tin', 'rain-glass'])
    const [first, ...rest] = bright.toSorted((a, b) => a - b)
    rest.reduce((before, one) => {
      expect(one / before).toBeGreaterThan(1.15)
      return one
    }, first!)
  })

  it('has rain on you outdoors and only on the roof indoors', () => {
    // 1. Set up: a yard, a kitchen, and the station, which is outdoors with a roof on
    const places: RoomId[] = ['garden', 'kitchen', 'station']

    // 2. Do one thing: let it rain on all three
    const rain = places.map(room => Object.keys(loops(room, RAIN)).filter(name => name.startsWith('rain')))

    // 3. Check: each has the right one, and the station has both
    expect(rain).toEqual([['rain'], ['rain-tiles'], ['rain', 'rain-glass']])
  })

  it('is louder in a wind and a good deal quieter in snow', () => {
    // 1. Set up: a dry day in January on the high street
    const [dry, windy, snowy] = (['dry', 'wind', 'snow'] as const).map(weather => under('street', { month: 'January', weather }))

    // 2. Do one thing: add up how loud each is
    const [still, blowing, muffled] = [dry!, windy!, snowy!].map(({ loops: playing }) => loudness(playing))

    // 3. Check: up, then less than half, and not a gull to be heard
    expect(blowing).toBeGreaterThan(still!)
    expect(muffled).toBeLessThan(still! / 2)
    expect([dry!.gulls, snowy!.gulls]).toEqual([soundOf('street', 'street').gulls, undefined])
  })

  it('has no bees in the rain, and none all winter', () => {
    // 1. Set up: the allotments in every month
    const hasBees = (sky: Sky) => 'bees' in loops('allotments', sky)

    // 2. Do one thing: listen for them on a dry day in each, and on a wet one in July
    const months = MONTHS.filter(month => hasBees({ month, weather: 'dry' }))
    const wet = hasBees({ month: 'July', weather: 'rain' })

    // 3. Check: March to October, and not while it rains
    expect(months).toEqual(['May', 'June', 'July', 'August', 'September', 'October', 'March', 'April'])
    expect(wet).toBe(false)
  })

  it('never turns anything up past full', () => {
    // 1. Set up: every room under every sky
    const all = Object.values(rooms).flatMap(({ id }) => WEATHERS.map(weather => loops(id, { month: 'January', weather })))

    // 2. Do one thing: find the loudest anything gets
    const most = Math.max(...all.flatMap(playing => Object.values(playing)))

    // 3. Check: under full
    expect(most).toBeLessThanOrEqual(0.9)
  })
})

describe('waking up under another sky', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts the rain and leaves the rest of the room alone', async () => {
    // 1. Set up: your bedroom, on a dry morning, with the room and the sea going
    const phone = fakeAudio()
    const playing = createSound(() => phone.context, () => 0.5)
    playing.setSettings({ hasMusic: false })
    playing.setPlace('bedroom', 'home', FAIR)
    playing.wake()
    await phone.pass(3)
    const running = () => phone.heard().filter(({ loop }) => loop)
    const before = running()

    // 2. Do one thing: sleep until a wet one
    playing.setPlace('bedroom', 'home', RAIN)
    await phone.pass(3)

    // 3. Check: one more loop than there was, and the others are the same ones, still going
    expect(before.length).toBeGreaterThan(1)
    expect(running()).toHaveLength(before.length + 1)
    expect(running()).toEqual(expect.arrayContaining(before))
  })
})
