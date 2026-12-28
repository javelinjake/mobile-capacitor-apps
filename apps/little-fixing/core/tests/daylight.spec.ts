import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LIGHT_CHANGES_OVER, lightAt, skyAt } from '../src/clock'
import { MONTHS } from '../src/rules/calendar'
import { rules } from '../src/rules/village'

/** The light in the first May, as it was before the months had light of their own: a minute, and what it is from then until the next. */
type Stretch = [from: number, red: number, green: number, blue: number, lamps: number, shadows: number]
const inMay = JSON.parse(readFileSync(new URL('./light-in-may.json', import.meta.url), 'utf8')) as Stretch[]

describe('the light in May', () => {
  it('is what it always was, at every minute of the day', () => {
    // 1. Set up: every minute from midnight until past when you nod off, and what each was before there were months
    const minutes = Array.from({ length: 26 * 60 }, (_, minute) => minute)
    const before = minutes.map(minute => inMay.findLast(([from]) => from <= minute)!.slice(1))

    // 2. Do one thing: look at the light at each
    const lights = minutes.map(minute => lightAt(minute, 'May'))

    // 3. Check: not one of them has changed
    expect(lights.map(({ colour, lamps, shadows }) => [...colour, lamps, shadows])).toEqual(before)
  })
})

/** The colour each stretch of the day settles on. */
const NAMES: Record<string, string> = { '255,241,220': 'gold', '255,255,255': 'plain', '255,208,160': 'orange', '226,160,178': 'rose', '120,126,196': 'blue' }

describe('the light in the rest of the year', () => {
  it('has half past four in the afternoon light in June, orange in May, and dark in December', () => {
    // 1. Set up: half past four in three of the months
    const months = ['June', 'May', 'December'] as const

    // 2. Do one thing: look at the light in each
    const lights = months.map(month => lightAt(16 * 60 + 30 + LIGHT_CHANGES_OVER, month))

    // 3. Check: plain, orange and blue, with the lamps lit only for the last
    expect(lights.map(({ colour }) => NAMES[colour.join()])).toEqual(['plain', 'orange', 'blue'])
    expect(lights.map(({ lamps }) => lamps)).toEqual([0, 0, 1])
  })

  it('is still blue with the lamps on when you get up in the dark months, until the sun is up', () => {
    // 1. Set up: seven in the morning in every month, and October a little later
    const atSeven = MONTHS.map(month => ({ month, light: lightAt(7 * 60, month) }))

    // 2. Do one thing: see where the lamps are on at seven, and look at October at first light and once it is up
    const dark = atSeven.filter(({ light }) => light.lamps === 1 && NAMES[light.colour.join()] === 'blue').map(({ month }) => month)
    const october = [434, 435 + LIGHT_CHANGES_OVER].map(minute => lightAt(minute, 'October'))

    // 3. Check: five months get up in the dark, and by twenty to eight in October it is gold with the lamps out
    expect(dark).toEqual(['October', 'November', 'December', 'January', 'February'])
    expect(october.map(({ colour, lamps }) => [NAMES[colour.join()], lamps])).toEqual([['blue', 1], ['gold', 0]])
  })

  it('goes round gold, plain, orange, rose and blue in every month, and never in a jump', () => {
    // 1. Set up: every minute from seven in the morning until you nod off, in each month
    const days = MONTHS.map(month => Array.from({ length: 18 * 60 }, (_, minute) => lightAt(7 * 60 + minute, month)))

    // 2. Do one thing: list the colours each day settles on, and find the biggest change from one minute to the next
    const settles = days.map(lights => lights.map(({ colour }) => NAMES[colour.join()]).filter((name, index, all) => name && name !== all[index - 1]))
    const jumps = days.flatMap(lights => lights.slice(1).map((light, index) => Math.max(...light.colour.map((part, channel) => Math.abs(part - lights[index]!.colour[channel]!)))))

    // 3. Check: all five in that order, after the last of the night in the dark months, and only small steps
    expect(settles.map(names => names.filter(name => name).join(' ').replace(/^blue /, ''))).toEqual(MONTHS.map(() => 'gold plain orange rose blue'))
    expect(Math.max(...jumps)).toBeLessThanOrEqual(7)
  })

  it('has the longest evening in June and the shortest in December', () => {
    // 1. Set up: when the lamps come on, month by month
    const lamps = MONTHS.map(month => ({ month, from: rules.daylight[month].roseFrom }))

    // 2. Do one thing: put them in order
    const inOrder = [...lamps].sort((a, b) => b.from - a.from)

    // 3. Check: June at one end and December at the other
    expect([inOrder[0]!.month, inOrder.at(-1)!.month]).toEqual(['June', 'December'])
  })

  it('turns the sky in the pictures at the same minute as the light', () => {
    // 1. Set up: the minute each change is over, in every month
    const changes = MONTHS.map((month) => {
      const { orangeFrom, roseFrom, blueFrom } = rules.daylight[month]
      return { month, times: [orangeFrom - 1, orangeFrom + LIGHT_CHANGES_OVER, roseFrom + LIGHT_CHANGES_OVER, blueFrom + LIGHT_CHANGES_OVER] }
    })

    // 2. Do one thing: ask how far the sky has turned at each
    const skies = changes.map(({ month, times }) => times.map(minute => Object.values(skyAt(minute, month)).join(' ')))

    // 3. Check: nothing by day, then orange, then rose over it, then night over that
    expect(skies).toEqual(MONTHS.map(() => ['0 0 0', '1 0 0', '1 1 0', '1 1 1']))
    expect([skyAt(7 * 60, 'December').night, skyAt(7 * 60, 'May').night]).toEqual([1, 0])
  })
})
