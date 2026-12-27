import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dateInLondon, todayInLondon } from '@/lib/london'

describe('the date in London, on a phone set to Tokyo', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'Asia/Tokyo')
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it.each([
    { time: 'in winter', before: '2027-01-14T23:59:59Z', after: '2027-01-15T00:00:00Z', dates: ['2027-01-14', '2027-01-15'] },
    { time: 'in summer, an hour ahead', before: '2027-07-14T22:59:59Z', after: '2027-07-14T23:00:00Z', dates: ['2027-07-14', '2027-07-15'] },
  ])('turns over at midnight there, $time', ({ before, after, dates }) => {
    // 1. Set up: a phone in Tokyo, where it is already breakfast time tomorrow
    expect(new Date(before).getHours()).toBeGreaterThanOrEqual(7)

    // 2. Do one thing: ask for the date a second before midnight in London, and on the stroke of it
    const asked = [before, after].map((moment) => {
      vi.setSystemTime(new Date(moment))
      return todayInLondon()
    })

    // 3. Check: two dates, and neither is by the clock in Tokyo
    expect(asked).toEqual(dates)
  })

  it('does not turn over at midnight where the phone is', () => {
    // 1. Set up: either side of midnight in Tokyo
    const [before, after] = ['2027-01-14T14:59:59Z', '2027-01-14T15:00:00Z'].map(moment => Date.parse(moment))

    // 2. Do one thing: ask for London’s date at both
    const asked = [dateInLondon(before!), dateInLondon(after!)]

    // 3. Check: it is the afternoon there, and the same day
    expect(asked).toEqual(['2027-01-14', '2027-01-14'])
  })
})
