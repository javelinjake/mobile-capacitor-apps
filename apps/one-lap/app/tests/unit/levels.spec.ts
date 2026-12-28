import type { SentLevel, StarTimes } from '@ld/one-lap-core'
import type { WaitingLap } from '@/lib/race/lap-queue'
import { levelById, LEVELS, placeAt, starTimes, starTimesOf } from '@ld/one-lap-core'
import { describe, expect, it } from 'vitest'
import { afterLap } from '@/features/drive/after-lap'
import { lineUp } from '@/features/drive/line-up'
import { levelNews, starNews } from '@/features/drive/star-news'
import { cupsOnShow, levelToDrive, starsOnLevels, withWaitingLevels } from '@/lib/race/level-list'
import { everyMate, standingsOf } from '@/lib/race/standings'
import { lap, table, TRACK } from './laps'

/** 3000, 2496 and 2100 steps for one, two and three stars. */
const TIMES: StarTimes = starTimes(2000)

function sent(id: string, normal: number | null = null, slower: number | null = null): SentLevel {
  return { id, name: id, map: [], stars: { normal: TIMES, slower: starTimes(2600) }, mine: { normal, slower }, mates: [] }
}

/** Stars held on the first few levels, in order. */
const holding = (...stars: number[]) => (id: string) => stars[LEVELS.findIndex(level => level.id === id)] ?? null

describe('stars on the list', () => {
  it('are the better of the two cars, each against its own times', () => {
    const starsOn = starsOnLevels([sent('village-1', 3000), sent('village-2', 5000), sent('village-3', 3000, 2700), sent('village-4')])
    expect(['village-1', 'village-2', 'village-3', 'village-4'].map(starsOn)).toEqual([1, 0, 3, null])
  })

  it('count a lap that is still on the phone, and not one slower than there was', () => {
    const waiting = (track: string, steps: number): WaitingLap => ({ track, pace: 'normal', steps, changes: [], drivenAt: '', isAfter: false })
    const { me, drivers, crews } = table([])
    const { levels } = withWaitingLevels({ now: 0, me, drivers, crews, levels: [sent('village-1'), sent('village-2', 2400)] }, [waiting('village-1', 2900), waiting('village-2', 2500), waiting('2026-12-24', 10)])
    expect(levels.map(level => level.mine.normal)).toEqual([2900, 2400])
  })
})

describe('what to drive next', () => {
  it.each([
    ['nothing driven', [], 'village-1'],
    ['a star on the first', [1], 'village-2'],
    ['no star on the second yet', [3, 0], 'village-2'],
    ['a cup done with too few stars', Array.from({ length: 10 }, () => 1), 'village-1'],
    ['a cup done with plenty', Array.from({ length: 10 }, () => 2), 'harbour-1'],
    ['the lot', LEVELS.map(() => 3), 'forest-10'],
  ])('with %s', (_, stars, id) => {
    expect(levelToDrive(holding(...stars)).id).toBe(id)
  })

  it('shows what a closed cup is waiting for', () => {
    const [village, harbour, town] = cupsOnShow(holding(3, 3, 2))
    expect(village).toMatchObject({ stars: 8, waitsFor: null })
    expect(harbour!.waitsFor).toMatchObject({ cup: { id: 'village' }, stars: 8 })
    expect(town!.waitsFor).toMatchObject({ cup: { id: 'harbour' }, stars: 0 })
    expect(cupsOnShow(holding(3, 3, 3, 3, 3, 3))[1]!.waitsFor).toBeNull()
  })
})

describe('what a lap did for your stars', () => {
  it.each([
    ['a first lap with none', 3012, null, 0, 0, '0.100 off your first star.'],
    ['a first lap with one', 3000, null, 1, 1, 'That’s one star. 4.200 off the second.'],
    ['two at once', 2496, 3500, 2, 2, 'That’s two stars. 3.300 off the third.'],
    ['the third', 2100, 2400, 3, 1, 'That’s all three stars.'],
    ['quicker, and no more', 2400, 2496, 2, 0, '2.500 off your third star.'],
    ['slower than your best', 2900, 2400, 2, 0, '6.667 off your third star.'],
    ['anything once you have them all', 2500, 2000, 3, 0, ''],
  ])('%s', (_, steps, before, held, fresh, words) => {
    expect(starNews(steps, before, TIMES)).toEqual({ held, fresh, words })
  })
})

describe('what a lap of a level opened', () => {
  const nameOf = (id: string) => (id === 'village-2' ? 'The Green' : undefined)
  const news = (id: string, starsOn: ReturnType<typeof holding>, stars: number) => levelNews(levelById(id)!, starsOn, stars, nameOf)

  it('says what a star would open, then opens it once', () => {
    expect(news('village-1', holding(), 0)).toEqual({ next: null, isTime: false, note: 'One star here opens The Green.' })
    expect(news('village-1', holding(0), 1)).toMatchObject({ next: { id: 'village-2' }, isTime: true, note: null })
    expect(news('village-1', holding(1), 2)).toMatchObject({ next: { id: 'village-2' }, isTime: false, note: null })
  })

  it('says when the next cup opens, wherever in the cup you are, and what it needs from the end of one', () => {
    expect(news('village-6', holding(3, 3, 3, 3, 3, 2), 3)).toMatchObject({ next: { id: 'village-7' }, isTime: true, note: 'The Harbour Cup is open.' })
    const ones = holding(...Array.from({ length: 9 }, () => 1))
    expect(news('village-10', ones, 2)).toEqual({ next: null, isTime: false, note: '18 stars open the Harbour Cup. You have 11.' })
    expect(news('forest-10', holding(...LEVELS.map(() => 2)), 3)).toEqual({ next: null, isTime: false, note: null })
  })

  it('puts the next track on the main button when this lap opened it, or left nothing to win', () => {
    const labels = (starsOn: ReturnType<typeof holding>, stars: number) => {
      const { main, others } = afterLap({ kind: 'level', newDay: null, news: news('village-1', starsOn, stars), hasCrew: true, again: () => {}, go: () => {} })
      return [main, ...others].map(({ label }) => label)
    }
    expect(labels(holding(), 1)).toEqual(['Next track', 'Again', 'Levels'])
    expect(labels(holding(1), 2)).toEqual(['Again', 'Next track', 'Levels'])
    expect(labels(holding(2), 3)).toEqual(['Next track', 'Again', 'Levels'])
    expect(labels(holding(3), 3)).toEqual(['Again', 'Next track', 'Levels'])
    expect(labels(holding(), 0)).toEqual(['Again', 'Levels'])
  })
})

describe('the pace car', () => {
  const times = starTimesOf(TRACK.quick).normal
  const quick = { steps: TRACK.quick.normal.steps, changes: [...TRACK.quick.normal.changes] }
  const lineUpFor = (laps: ReturnType<typeof lap>[], rival: string | null = null) => {
    const today = table(laps)
    return lineUp(TRACK, 'normal', standingsOf(today, today.crews[0]!, 'normal').rows, laps.find(one => one.userId === 'me') ?? null, rival)
  }

  it('is there when nobody has driven, going for one star, and the clock compares you with it', () => {
    const { best, mates, paceCar, against } = lineUpFor([])
    expect([best, mates]).toEqual([null, []])
    expect(paceCar).toMatchObject({ name: 'One star', stars: 1, colour: 'pace-car' })
    expect(paceCar!.trail.steps).toBe(times[0])
    expect(against).toBe(paceCar!.trail)
  })

  it('follows the quick lap, and is over the line exactly on time', () => {
    const { trail } = lineUpFor([]).paceCar!
    const { best } = lineUpFor([lap('me', quick.steps, quick)])
    const [end, wanted] = [placeAt(trail, times[0]), placeAt(best!, quick.steps)]
    expect(Math.hypot(end.x - wanted.x, end.y - wanted.y)).toBeLessThan(1)
    expect(trail.reached.at(-1)).toBe(times[0])
  })

  it('goes for the next star you have not got, and stays at home once you have them all', () => {
    const slow = lap('me', times[0], { changes: quick.changes })
    expect(lineUpFor([slow]).paceCar).toMatchObject({ name: 'Two stars', stars: 2 })
    expect(lineUpFor([slow]).against).toBe(lineUpFor([slow]).best)
    expect(lineUpFor([lap('me', quick.steps, quick)]).paceCar).toBeNull()
  })

  it('makes way for mates: three of them, and there is no need for it', () => {
    const mates = ['leah', 'marcus', 'dad'].map(id => lap(id, quick.steps, quick))
    expect(lineUpFor(mates).paceCar).toBeNull()
    expect(lineUpFor(mates.slice(1)).paceCar).not.toBeNull()
    expect(lineUpFor(mates.slice(1), 'dad').against).toBe(lineUpFor(mates.slice(1), 'dad').mates[0]!.trail)
  })
})

it('puts everybody from all your groups in a level’s table, once each', () => {
  const one = table([lap('leah', 2700), lap('dad', 2900)])
  const crews = [{ ...one.crews[0]!, members: [{ userId: 'leah', since: '' }] }, { ...one.crews[0]!, id: 'other', members: [{ userId: 'leah', since: '' }, { userId: 'dad', since: '' }] }]
  expect(standingsOf(one, everyMate(crews), 'normal').rows.map(row => row.name)).toEqual(['Leah', 'Dad'])
  expect(everyMate([])).toBeNull()
})
