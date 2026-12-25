import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { lightAt } from '../src/clock'

/** The light in the first May, as it was before the months had light of their own: a minute, and what it is from then until the next. */
type Stretch = [from: number, red: number, green: number, blue: number, lamps: number, shadows: number]
const inMay = JSON.parse(readFileSync(new URL('./light-in-may.json', import.meta.url), 'utf8')) as Stretch[]

describe('the light in May', () => {
  it('is what it always was, at every minute of the day', () => {
    // 1. Set up: every minute from midnight until past when you nod off, and what each was before there were months
    const minutes = Array.from({ length: 26 * 60 }, (_, minute) => minute)
    const before = minutes.map(minute => inMay.findLast(([from]) => from <= minute)!.slice(1))

    // 2. Do one thing: look at the light at each
    const lights = minutes.map(minute => lightAt(minute))

    // 3. Check: not one of them has changed
    expect(lights.map(({ colour, lamps, shadows }) => [...colour, lamps, shadows])).toEqual(before)
  })
})
