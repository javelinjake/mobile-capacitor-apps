import type { Weather } from '../src/rules/weather'
import { describe, expect, it } from 'vitest'
import { bigDayOn } from '../src/rules/big-days'
import { DAYS_IN_A_YEAR, monthOf } from '../src/rules/calendar'
import { weatherOn } from '../src/rules/weather'

const YEAR = Array.from({ length: DAYS_IN_A_YEAR }, (_, index) => index + 1)
const SEEDS = Array.from({ length: 300 }, (_, index) => index + 1)

describe('the weather', () => {
  it('is the same however often you look, and is not the same in every village', () => {
    // 1. Set up: a year in one village, and a year in another
    const year = (seed: number) => YEAR.map(day => weatherOn({ seed, day }))

    // 2. Do one thing: look twice at the first
    const [once, twice, another] = [year(4), year(4), year(5)]

    // 3. Check: opening the app again never changes the sky
    expect(twice).toEqual(once)
    expect(another).not.toEqual(once)
  })

  it('is dry for the first two days and for every big day', () => {
    // 1. Set up: those days, in three hundred villages
    const days = YEAR.filter(day => day <= 2 || bigDayOn(day))

    // 2. Do one thing: look at the sky on each
    const skies = SEEDS.flatMap(seed => days.map(day => weatherOn({ seed, day })))

    // 3. Check: nobody learns the way in the rain, and nobody’s day is washed out
    expect(new Set(skies)).toEqual(new Set(['dry']))
  })

  it('is English: it can snow in January and never in July, and it rains on the bank holiday', () => {
    // 1. Set up: every sky in three hundred villages, by month
    const skies = (month: string) => new Set<Weather>(SEEDS.flatMap(seed => YEAR.filter(day => monthOf(day) === month).map(day => weatherOn({ seed, day }))))

    // 2. Do one thing: look at one month in the dark half and one in the light half
    const [january, july] = [skies('January'), skies('July')]

    // 3. Check: snow in one and not the other, and rain on the first Monday in August whoever you are
    expect(january).toContain('snow')
    expect([...july].sort()).toEqual(['dry', 'rain', 'wind'])
    expect(new Set(SEEDS.map(seed => weatherOn({ seed, day: 22 })))).toEqual(new Set(['rain']))
  })
})
