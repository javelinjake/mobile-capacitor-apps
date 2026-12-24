import { describe, expect, it } from 'vitest'
import { arrivalOf, closesAt, daysOf, firstColour, gapWords, lapWords, placeWords, pointsWords, productOf, raceDay, seasonById, seasonOf, weekOf } from '../src'

const at = (iso: string) => Date.parse(iso)
const LAP = 23 * 120

describe('the race day', () => {
  it('changes at midnight in the UK, summer and winter', () => {
    expect(raceDay(at('2026-12-24T23:59:59Z'))).toBe('2026-12-24')
    expect(raceDay(at('2026-12-25T00:00:00Z'))).toBe('2026-12-25')
    expect(raceDay(at('2027-06-01T22:59:59Z'))).toBe('2027-06-01')
    expect(raceDay(at('2027-06-01T23:00:00Z'))).toBe('2027-06-02')
    expect(closesAt('2026-12-24')).toBe(at('2026-12-25T00:00:00Z'))
  })

  it('counts a lap started at 23:59:50 for that day', () => {
    expect(arrivalOf('2026-12-24', at('2026-12-24T23:59:50Z') + LAP / 120 * 1000 + 800, LAP)).toBe('counts')
  })

  it('takes one that could not be sent for an hour, marked late, and then stops', () => {
    expect(arrivalOf('2026-12-24', at('2026-12-25T00:00:40Z'), LAP)).toBe('late')
    expect(arrivalOf('2026-12-24', at('2026-12-25T00:59:59Z'), LAP)).toBe('late')
    expect(arrivalOf('2026-12-24', at('2026-12-25T01:00:00Z'), LAP)).toBe('over')
  })

  it('has no lap for tomorrow', () => {
    expect(arrivalOf('2026-12-25', at('2026-12-24T23:59:59Z'), LAP)).toBe('not-yet')
  })

  it('names a week by its Monday', () => {
    expect(['2026-12-21', '2026-12-24', '2026-12-27', '2026-12-28'].map(weekOf)).toEqual(['2026-12-21', '2026-12-21', '2026-12-21', '2026-12-28'])
  })
})

describe('seasons', () => {
  it('has ninety days in this winter, over the new year', () => {
    const winter = seasonOf('2027-01-15')
    expect(winter).toEqual({ id: 'winter-2026', name: 'Winter', from: '2026-12-01', to: '2027-02-28' })
    expect(daysOf(winter)).toHaveLength(90)
    expect(seasonOf('2026-12-01')).toEqual(winter)
  })
  it('knows the others, and a leap year', () => {
    expect(['2027-03-01', '2027-06-30', '2027-11-30', '2027-12-01'].map(day => seasonOf(day).id)).toEqual(['spring-2027', 'summer-2027', 'autumn-2027', 'winter-2027'])
    expect(seasonOf('2028-01-01').to).toBe('2028-02-29')
  })
  it('finds one by its id, and nothing by anything else', () => {
    expect(seasonById('spring-2027')).toEqual(seasonOf('2027-04-01'))
    expect([seasonById('spring'), seasonById('monsoon-2027'), seasonById(4)]).toEqual([null, null, null])
    expect(productOf({ id: 'winter-2026' })).toBe('onelap_season_winter_2026')
  })
})

describe('how times are written', () => {
  it('uses thousandths, and minutes only when there are some', () => {
    expect([2781, 2840, 120 * 60, 120 * 63 + 30].map(lapWords)).toEqual(['23.175', '23.667', '1:00.000', '1:03.250'])
    expect([53, -17, 0].map(steps => gapWords(steps))).toEqual(['0.442', '0.142', '0.000'])
    expect(gapWords(1, 2)).toBe('0.01')
  })
  it('counts places', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 20, 21, 22].map(placeWords)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '20th', '21st', '22nd'])
    expect([pointsWords(1), pointsWords(18)]).toEqual(['1 point', '18 points'])
  })
  it('gives new people different free colours', () => {
    expect([1, 2, 3, 4, 5].map(firstColour)).toEqual(['gulf-coast', 'racing-green', 'pit-lane', 'marigold', 'gulf-coast'])
  })
})
