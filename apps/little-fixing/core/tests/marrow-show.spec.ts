import type { Save } from '../src'
import { describe, expect, it } from 'vitest'
import { bigDayWords, marrowGame as game, growers, lastYearWords } from '../src'

/** Six marrows: that the numbers always give two of them away, and never any of the others, and what becomes of whatever you make of it. */

const DAY = 34
const YEAR = 84
/** A hundred villages, for three years each. */
const shows = Array.from({ length: 300 }, (_, index) => game.showFor({ seed: Math.floor(index / 3), day: DAY + YEAR * (index % 3) }))
const show = shows[0]!

/** Three rosettes, in an order that has something wrong with it. */
const honest = (one: game.Show) => game.rightOrder(one)
const helped = game.helpedIn(show)

describe('six marrows', () => {
  it('have two that have been helped, and the three numbers give away those two and nobody else', () => {
    // 1. Set up: three hundred shows, and the sum that Joyce tells you to do
    const threeTimes = (sizes: game.Sizes) => Math.abs(sizes.length - 3 * sizes.middle) <= 12
    const half = (sizes: game.Sizes) => Math.abs(sizes.middle - 2 * sizes.stalk) <= 7

    // 2. Do one thing: do it for all of them
    const found = shows.map(one => one.flatMap(({ sizes }, at) => threeTimes(sizes) && half(sizes) ? [] : [at]))

    // 3. Check: the two, every time, and the game thinks so as well
    expect(found).toEqual(shows.map(one => game.helpedIn(one)))
    expect(found.every(two => two.length === 2)).toBe(true)
    expect(shows.every(one => one.every(({ sizes, helped: help }) => game.isOdd(sizes) === (help !== null)))).toBe(true)
  })

  it('trick anybody who only looks at which is the biggest', () => {
    // 1. Set up: the three biggest at each show, by the numbers on the callipers
    const biggest = shows.map(one => one.map((_, at) => at).toSorted((a, b) => game.inAll(one[b]!.sizes) - game.inAll(one[a]!.sizes)).slice(0, 3))

    // 2. Do one thing: pin the rosettes on those
    const popped = shows.map((one, index) => game.poppedIn(one, biggest[index]!).length)

    // 3. Check: at least one of them comes off, at every show there is
    expect(Math.min(...popped)).toBeGreaterThan(0)
  })

  it('have six different people’s names on, and nobody helps theirs two years running', () => {
    // 1. Set up: who had helped, at each village’s three shows
    const helpers = shows.map(one => game.helpedIn(one).map(at => one[at]!.who))

    // 2. Do one thing: see whether anybody in one year’s was in the year before’s
    const again = helpers.filter((two, index) => index % 3 > 0 && two.some(who => helpers[index - 1]!.includes(who)))

    // 3. Check: nobody, and everybody has a card and something to say at the table
    expect(again).toEqual([])
    expect(shows.every(one => new Set(one.map(({ who }) => who)).size === game.OF_THEM)).toBe(true)
    expect(shows.flat().every(({ who }) => who in growers)).toBe(true)
    expect(helpers.flat().every(who => who in lastYearWords)).toBe(true)
  })

  it('have one from somebody who helped theirs the year before, every year, and it is all marrow this time', () => {
    // 1. Set up: whose had been helped, at each village’s three shows
    const whose = (one: game.Show, isHelped: boolean) => one.filter(({ helped: help }) => (help !== null) === isHelped).map(({ who }) => who)

    // 2. Do one thing: look for them among the honest ones the year after
    const back = shows.flatMap((one, index) => index % 3 === 0 ? [] : [whose(one, false).filter(who => whose(shows[index - 1]!, true).includes(who)).length])

    // 3. Check: there is always one to say “this one’s real”, and not always the same person
    expect(Math.min(...back)).toBe(1)
    expect(new Set(shows.flatMap(one => whose(one, false))).size).toBe(Object.keys(growers).length)
  })

  it('have Fitz’s in, and it is always the second biggest that is all marrow', () => {
    // 1. Set up: the right three rosettes for every show
    const right = shows.map(one => honest(one).map(at => one[at]!.who))

    // 2. Do one thing: look at who has the blue one
    const second = new Set(right.map(([, blue]) => blue))

    // 3. Check: Fitz, and it has been Fitz every time
    expect(second).toEqual(new Set(['Fitz']))
    expect(game.fitzIs(show, honest(show))).toBe('second')
  })

  it('leave Fitz second wherever you put him, and nobody else without a rosette who minds', () => {
    // 1. Set up: Fitz first, second, third and nowhere at all
    const his = show.findIndex(({ who }) => who === 'Fitz')
    const [one, two, three] = show.map((_, at) => at).filter(at => at !== his)
    const given = [[his, one!, two!], [one!, his, two!], [one!, two!, his], [one!, two!, three!]]

    // 2. Do one thing: give them out
    const settled = given.map(rosettes => ({ is: game.fitzIs(show, rosettes), after: game.settled(show, rosettes) }))

    // 3. Check: he has the blue one every time, and it is only the blue one that has moved
    expect(settled).toEqual([
      { is: 'first', after: [one, his, two] },
      { is: 'second', after: [one, his, two] },
      { is: 'third', after: [one, his, two] },
      { is: 'nowhere', after: [one, his, three] },
    ])
  })
})

describe('the judge', () => {
  const judged = (patch: Partial<game.Judging>) => game.howItWent(show, { rosettes: honest(show), marked: helped, isSaid: true, ...patch })

  it('has two best ways for it to go, and what you say is the difference', () => {
    // 1. Set up: the right three rosettes, and a question mark by the right two

    // 2. Do one thing: say so, or say nothing
    const went = [judged({}), judged({ isSaid: false })]

    // 3. Check: one of each, all three rosettes right, and whose they were is written down
    const names = helped.map(at => show[at]!.who).join(', ')
    expect(went).toEqual([{ went: 'said', place: 3, answer: names }, { went: 'quiet', place: 3, answer: names }])
  })

  it('still has a show that ends well after a mistake of any kind', () => {
    // 1. Set up: nobody marked, only one of them, somebody honest marked as well, and a rosette on a bit of filler
    const [first, second, third] = honest(show)

    // 2. Do one thing: judge it like that
    const went = [
      judged({ marked: [], isSaid: false }),
      judged({ marked: [helped[0]!] }),
      judged({ marked: [...helped, first!] }),
      judged({ rosettes: [helped[0]!, second!, third!] }),
      judged({ rosettes: [third!, second!, first!] }),
    ].map(one => one.went)

    // 3. Check: three honest rosettes, one that came off with a piece, and mixing up the order spoils nothing
    expect(went).toEqual(['near', 'near', 'near', 'popped', 'said'])
    expect(went.every(one => bigDayWords['marrow-show']!.ends[one])).toBe(true)
  })

  it('knows who was marked and should not have been, but only if you say so', () => {
    // 1. Set up: a question mark by one that is all marrow
    const [first] = honest(show)
    const judging = { rosettes: [], marked: [first!], isSaid: true }

    // 2. Do one thing: say so, and do not
    const cut = [game.wronglySaid(show, judging), game.wronglySaid(show, { ...judging, isSaid: false })]

    // 3. Check: that one is cut in half, and nobody’s is if you kept it to yourself
    expect(cut).toEqual([[first], []])
  })

  it('is remembered next year by the two of them, whichever it was, and not the year after that', () => {
    // 1. Set up: a show where you found them, for each way it could go
    const { answer } = judged({})
    const save = (went: string, year: number, day: number) => ({ day, bigDays: { 'marrow-show': { year, went, answer } } }) as unknown as Save

    // 2. Do one thing: come back a year later, and two years later
    const next = [save('said', 1, DAY + YEAR), save('quiet', 1, DAY + YEAR), save('near', 1, DAY + YEAR), save('said', 1, DAY + 2 * YEAR)].map(game.remembered)

    // 3. Check: both of them know, and there is nothing to remember about a year when nobody was found out
    const who = helped.map(at => show[at]!.who)
    expect(next).toEqual([{ said: true, who }, { said: false, who }, null, null])
  })
})
