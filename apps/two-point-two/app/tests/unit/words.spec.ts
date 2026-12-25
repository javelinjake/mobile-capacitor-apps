import { newSave } from '@ld/two-point-two-core'
import { describe, expect, it } from 'vitest'
import { longDateName, stopName, touchTime } from '@/lib/clock'
import { lineForTime, sendWords } from '@/lib/result-words'
import { count, earlyWords, lostWords, roomWords, timeWords } from '@/lib/words'

describe('times in words', () => {
  it('always has three places', () => {
    expect([2187, 2200, 7, 12_045].map(timeWords)).toEqual(['2.187', '2.200', '0.007', '12.045'])
  })

  it('never says a wheel was lost by nothing', () => {
    expect([1, 90, 94, 600, 1234].map(earlyWords)).toEqual(['0.01', '0.09', '0.09', '0.60', '1.23'])
  })

  it('says how much room is left in a job the way a person would', () => {
    expect(roomWords('swap', 100)).toBe('The tyre swap still has a tenth in it.')
    expect(roomWords('jackUp', 40)).toBe('The jack going up still has four hundredths in it.')
    expect(roomWords('nutOn', 310)).toBe('The new nut still has three tenths in it.')
    expect(roomWords('nutOff', 11)).toBe('The old nut still has a hundredth in it.')
    expect(roomWords('jackDown', 1020)).toBe('The drop still has a whole second in it.')
  })

  it('counts clicks', () => {
    const lost = { at: 0, early: 90, would: 2106 }
    expect(lostWords({ ...lost, during: 'nutOn', clicksLeft: 1 })).toBe('The nut had one more click to go.')
    expect(lostWords({ ...lost, during: 'nutOn', clicksLeft: 2 })).toBe('The nut had two more clicks to go.')
    expect(count(12, 'go', 'goes')).toBe('12 goes')
  })
})

describe('days in words', () => {
  it('names a stop by its weekday for a week, and by its date after', () => {
    expect(longDateName('2026-12-24')).toBe('Thursday 24 December')
    expect(stopName('2026-12-24', '2026-12-24')).toBe('Thursday’s stop')
    expect(stopName('2026-12-24', '2026-12-30')).toBe('Thursday’s stop')
    expect(stopName('2026-12-24', '2026-12-31')).toBe('The 24 December stop')
  })
})

describe('when a finger came down', () => {
  it('is the touch’s own time, and not when the page got round to it', () => {
    expect(touchTime({ timeStamp: 1000 }, 1015)).toBe(1000)
  })

  it('is now, for a stamp from some other clock', () => {
    expect(touchTime({ timeStamp: 1_790_000_000_000 }, 1015)).toBe(1015)
    expect(touchTime({ timeStamp: 3 }, 90_000)).toBe(90_000)
  })
})

describe('what is said about a time', () => {
  const parts = { jackUp: 214, nutOff: 431, swap: 702, nutOn: 618, jackDown: 222 }
  const save = newSave()
  const with3 = (best: number, goes = 5) => ({ ...save, times: { ...save.times, three: { recent: [best], best, goes, lost: 0 } } })
  const DATE = '2026-12-24'
  const daily = { ...with3(2187), dailies: { [DATE]: { made: 1, hands: 'three' as const, parts } } }

  it('is the best news there is', () => {
    expect(lineForTime(with3(2187, 1), 'three', parts)).toBe('That’s one to beat')
    expect(lineForTime(with3(2187), 'three', parts)).toBe('Your best ever')
    expect(lineForTime(with3(2100), 'three', { ...parts, swap: 900 })).toBe('0.285 off your best')
    expect(lineForTime({ ...daily, mates: { [DATE]: [{ name: 'Priya', hands: 'three', time: 2231 }] } }, 'three', parts, DATE)).toBe('Fastest of everyone you know')
  })

  it('says where it came, once it is no best', () => {
    const slower = { ...with3(1900), dailies: { [DATE]: { made: 1, hands: 'three' as const, parts: { ...parts, swap: 900 } } } }
    const mate = (name: string, time?: number) => ({ name, hands: 'three' as const, ...(time === undefined ? {} : { time }) })
    expect(lineForTime({ ...slower, mates: { [DATE]: [mate('Priya', 2231), mate('Dan')] } }, 'three', { ...parts, swap: 900 }, DATE)).toBe('Number two of three, so far')
    expect(lineForTime({ ...slower, mates: { [DATE]: [mate('Priya', 2231)] } }, 'three', { ...parts, swap: 900 }, DATE)).toBe('Last of two, so far')
  })

  it('knows who it is being sent to only if there is one of them', () => {
    const dan = { name: 'Dan', hands: 'three' as const }
    expect(sendWords(save)).toBe('Send it to a mate')
    expect(sendWords({ ...save, mates: { [DATE]: [dan], '2026-12-25': [dan] } })).toBe('Send it to Dan')
    expect(sendWords({ ...save, mates: { [DATE]: [dan, { ...dan, name: 'Priya' }] } })).toBe('Send it round')
  })
})
