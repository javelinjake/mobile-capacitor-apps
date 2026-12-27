import { describe, expect, it } from 'vitest'
import { bookShells } from '../src/rules/book'
import { isCardDay } from '../src/rules/notice-board'
import { village } from '../src/rules/village'
import { ALWAYS_WRONG, BUILDS_THE_PLANS, GIVES_THINGS_AWAY, KINDS, ONLY_REPAIRS, readingInMay } from '../src/simulate'
import { gameOf, summaryOf } from './games'

/** The numbers in the config, held to what they are there for. */

describe('the numbers', () => {
  it('begin Nether Creak with quick jobs, which its own workbench can print', () => {
    // 1. Set up: the first job from each of the three people there
    const first = village.extras.filter(({ set }) => set === 'nether-creak').slice(0, 3)

    // 2. Do one thing: see how long each takes to print
    const minutes = first.map(job => job.minutes)

    // 3. Check: an hour or less, and small enough for the travelling printer
    expect(minutes).toHaveLength(3)
    expect(Math.max(...minutes)).toBeLessThanOrEqual(60)
    expect(first.some(({ big }) => big)).toBe(false)
  })

  it('leave a little room in May for somebody new who sees to every card and present', () => {
    // 1. Set up: somebody who does all of that, and what there is to read
    const { may } = summaryOf(GIVES_THINGS_AWAY, 5)

    // 2. Do one thing: add the two together
    const minutes = may + readingInMay(village) / 60

    // 3. Check: inside the 75 minutes, with something over
    expect(minutes).toBeLessThanOrEqual(74.75)
  })

  it('put the first card on the notice board on the last day of May', () => {
    // 1. Set up: the first ten days
    const days = Array.from({ length: 10 }, (_, day) => day + 1)

    // 2. Do one thing: see which is the first
    const first = days.find(day => isCardDay({ day }))

    // 3. Check: the seventh, so there is something new on it, and the six before have room
    expect(first).toBe(7)
  })

  it('let somebody who lives on repairs buy a place for the works before it opens in September', () => {
    // 1. Set up: somebody who never posts an order
    // 2. Do one thing: play their game
    const { moved } = gameOf(ONLY_REPAIRS, 1)

    // 3. Check: out of the box room by the end of June, and in the works by the end of October
    expect(moved.garage).toBeLessThanOrEqual(14)
    expect(moved['works-1'] ?? moved['works-2']).toBeLessThanOrEqual(42)
  })

  it('leave somebody who does everything less in the tin at the light than they had before', () => {
    // 1. Set up: three villages
    const games = [1, 2, 3].map(seed => gameOf(KINDS[0]!, seed))

    // 2. Do one thing: count what is in the tin at the end
    const tins = games.map(({ save }) => save.cash)

    // 3. Check: under the £5,000 it used to be, and enough to begin on the plans
    expect(Math.max(...tins)).toBeLessThan(5000)
    expect(Math.min(...tins)).toBeGreaterThan(1500)
  })

  it('do not let savings build half of the plans on the first day', () => {
    // 1. Set up: somebody who does everything, and has all of that saved up
    const { save } = gameOf(BUILDS_THE_PLANS, 1)

    // 2. Do one thing: see how many were finished on the first day that any was
    const days = Object.values(save.plans).map(plan => plan!.day!).toSorted((a, b) => a - b)
    const atOnce = days.filter(day => day === days[0]).length

    // 3. Check: five at the very most, and the last is a month or more after them
    expect(atOnce).toBeLessThanOrEqual(5)
    expect(days.at(-1)! - days[0]!).toBeGreaterThanOrEqual(21)
  })
})

describe('the plastics that come out of the book', () => {
  it('bring silk a little before the ending to somebody who does everything at home, and glow and brass after even steps', () => {
    // 1. Set up: their village as it was a fortnight before the light, and the night before it
    const light = gameOf(KINDS[0]!, 1).save.fitted['lens-gear']!.day
    const saves = [14, 1].map(nights => gameOf(KINDS[0]!, 1, light - nights).save)

    // 2. Do one thing: see whether it has given them silk
    const isSilkYours = saves.map(save => bookShells(village, save).find(({ id }) => id === 'silk')!.isYours)
    const [, silk, glow, brass] = bookShells(village, saves[1]!).map(({ share }) => share)

    // 3. Check: it comes in between, and the other two are as far apart as each other
    expect(isSilkYours).toEqual([false, true])
    expect(glow! - silk!).toBe(brass! - glow!)
  })
})

describe('jobs of a different kind', () => {
  it('are there on an evening in August when everything else is a matter of the fit', () => {
    // 1. Set up: the one game in two hundred where there was nothing else, on day 23. The bench at the station was asked for then
    // 2. Do one thing: play it to the end of that month
    const { diary } = gameOf(ALWAYS_WRONG, 65, 28)

    // 3. Check: whenever two jobs running were alike, there was another kind to go to
    expect(diary.moreOfTheSame).toBe(0)
  })
})
