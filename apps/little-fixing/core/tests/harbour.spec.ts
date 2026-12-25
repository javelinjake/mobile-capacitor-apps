import type { Save } from '../src'
import { describe, expect, it } from 'vitest'
import { ahead, isFree, isThere, rooms, village, waysFrom } from '../src'
import { isMarketOn } from '../src/places/harbour'
import { everywhere, fitted, saveWith } from './save-with'

const FRIDAY = 5
const FOUR = 16 * 60
const at = (day: number, minute: number, parts: string[] = ['lantern-clips']): Save => saveWith({ day, minute, fitted: fitted(...parts), open: everywhere, hasTicket: true })

describe('the Friday market', () => {
  it('comes at four on a Friday, and every Friday after', () => {
    // 1. Set up: the lanterns are up, one minute before four and at four
    const moments = [at(FRIDAY, FOUR - 1), at(FRIDAY, FOUR), at(FRIDAY + 7, FOUR)]

    // 2. Do one thing: look for the stalls
    const seen = moments.map(isMarketOn)

    // 3. Check: none early, then all of them, both weeks
    expect(seen).toEqual([false, true, true])
  })

  it('does not come on any other day', () => {
    // 1. Set up: six in the evening, every day of a week
    const week = [1, 2, 3, 4, 5, 6, 7].map(day => at(day, 18 * 60))

    // 2. Do one thing: look for the stalls
    const days = week.filter(isMarketOn).map(({ day }) => day)

    // 3. Check: only Friday
    expect(days).toEqual([FRIDAY])
  })

  it('waits for the lanterns', () => {
    // 1. Set up: a Friday evening with nothing over the quay but a wire
    const dark = at(FRIDAY, 18 * 60, [])

    // 2. Do one thing: look for the stalls
    const isOn = isMarketOn(dark)

    // 3. Check: nobody sells jumpers in the dark
    expect(isOn).toBe(false)
  })

  it('leaves room to walk between the stalls, and stands in nobody’s place', () => {
    // 1. Set up: the busiest the quay gets, coming down off the tram
    const { harbour } = rooms
    const busy = at(FRIDAY, 18 * 60, village.parts.map(({ id }) => id))
    const { to } = waysFrom(harbour, tile => isFree(harbour, busy, tile, []), harbour.entrances['off-the-tram']!.at)

    // 2. Do one thing: try to get to everything there, and to everywhere anybody stands
    const things = harbour.things.filter(thing => isThere(busy, thing)).filter(thing => !thing.at.some(tile => (['up', 'down', 'left', 'right'] as const).some(way => to(ahead(tile, way)) !== null))).map(({ id }) => id)
    const spots = Object.entries(harbour.spots).filter(([, spot]) => to(spot.at) === null).map(([name]) => name)

    // 3. Check: you can
    expect([things, spots]).toEqual([[], []])
  })
})
