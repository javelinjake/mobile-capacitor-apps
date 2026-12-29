import type { Day } from '../src/day/types'
import { describe, expect, it } from 'vitest'
import { newDay } from '../src/day/new-day'
import { play } from '../src/day/play'
import { isSame, keyOf } from '../src/goods/things'
import { board, customer, day, jugOnTheStall, thing } from './helpers'

const getOneOut = (today: Day) => play(today, { kind: 'van' }).day

/** The first morning of a lot of different games, on every sort of day. */
const mornings = Array.from({ length: 400 }, (_, game) => newDay({ game: game + 1, number: 1 + game % 40, jobsDone: game % 13, board: [], isUnlocked: true }))

describe('the van', () => {
  it('puts the next thing in the first empty space', () => {
    const today = day({ board: board('Teacup', null, null) })

    const { day: after, happened } = play(today, { kind: 'van' })

    expect(happened).toEqual({ kind: 'out', at: 1 })
    expect(after.board[1]).not.toBeNull()
    expect(after.van).toBe(today.van - 1)
  })

  it('does nothing when the stall is full, and doesn’t use anything up', () => {
    const today = day({ board: board('Teacup', 'Candle') })

    const { day: after, happened } = play(today, { kind: 'van' })

    expect(happened.kind).toBe('nothing')
    expect(after).toBe(today)
  })

  it('does nothing when it’s empty', () => {
    const today = day({ van: 0 })

    expect(play(today, { kind: 'van' }).day).toBe(today)
  })
})

describe('customers', () => {
  it('leave when they’ve waited long enough, and somebody else steps up', () => {
    const today = day({ here: [customer({ id: 900, goesLeft: 1 }), null, null] })

    const after = getOneOut(today)

    expect(after.walked).toBe(1)
    expect(after.here[0]?.id).not.toBe(900)
  })

  it('wait as long as you like when nobody leaves', () => {
    const today = day({ here: [customer({ goesLeft: 1 }), null, null] })

    const { day: after } = play(today, { kind: 'van' }, { nobodyLeaves: true })

    expect(after.here[0]).toEqual(customer({ goesLeft: 1 }))
  })

  it('leave the thing on your stall when they walk off', () => {
    const today = day({ here: [customer({ top: 10, patience: 1 }), null, null], board: jugOnTheStall() })

    const { day: after, happened } = play(today, { kind: 'ask', at: 0, place: 0, price: 19 })
    const { day: later, happened: again } = play(after, { kind: 'ask', at: 0, place: 0, price: 19 })

    expect(happened.kind).toBe('cross')
    expect(again.kind).toBe('gone')
    expect(later.board).toEqual(today.board)
    expect(later.walked).toBe(1)
  })

  it('never all want the same exact thing', () => {
    // Whatever they have seen on the stall, one of a kind can only please one of them.
    for (const morning of mornings) {
      let today: Day = { ...morning, board: morning.board.map((_, at) => at === 0 ? { ...thing('Teapot'), id: 999 } : null) }
      for (let turn = 0; turn < 30; turn++) {
        const [first, second, third] = today.here
        if (first && second && third)
          expect(isSame(first.wants, second.wants) && isSame(second.wants, third.wants), JSON.stringify(today.here)).toBe(false)
        today = getOneOut(today)
      }
    }
  })

  it('never start with an offer that’s more than their top', () => {
    const everybody = mornings.flatMap(({ here }) => here).filter(someone => someone !== null)

    expect(everybody.length).toBeGreaterThan(1000)
    for (const { offer, top } of everybody)
      expect(offer).toBeLessThanOrEqual(top)
  })

  it('come once each before anybody comes twice', () => {
    const { people } = newDay({ game: 3, number: 1, jobsDone: 0, board: [], isUnlocked: false })

    // Four people come on the first day, so eight customers are each of them twice.
    expect(new Set(people.slice(0, 4)).size).toBe(4)
    expect(new Set(people.slice(4)).size).toBe(4)
  })

  it('stay away until the game is bought, if they come with it', () => {
    const free = newDay({ game: 1, number: 30, jobsDone: 4, board: [], isUnlocked: false })
    const bought = newDay({ game: 1, number: 30, jobsDone: 12, board: [], isUnlocked: true })

    const paidFor = ['lund', 'twins', 'mo', 'blythe']
    expect(free.people.filter(who => paidFor.includes(who))).toEqual([])
    expect(bought.people.filter(who => paidFor.includes(who)).length).toBeGreaterThan(0)
  })
})

describe('selling', () => {
  it('takes their offer, and the thing goes with them', () => {
    const today = day({ here: [customer({ offer: 6 }), null, null], board: jugOnTheStall() })

    const { day: after, happened } = play(today, { kind: 'take', at: 0, place: 0 })

    expect(after.takings).toBe(6)
    expect(after.board[0]).toBeNull()
    expect(happened).toMatchObject({ kind: 'sold', wouldHave: 10, sale: { price: 6, isFirstOffer: true } })
  })

  it('won’t sell somebody a thing they don’t want', () => {
    const today = day({ here: [customer(), null, null], board: jugOnTheStall() })

    expect(play(today, { kind: 'take', at: 1, place: 0 }).day).toBe(today)
  })

  it('won’t ask for a price that the slider hasn’t got', () => {
    const today = day({ here: [customer(), null, null], board: jugOnTheStall() })

    for (const price of [0, -5, 6.2, 900, Number.NaN])
      expect(play(today, { kind: 'ask', at: 0, place: 0, price }).day).toBe(today)
  })

  it('gets 40% of the price from the scrap man', () => {
    const today = day({ board: board('Teacup') })

    const { day: after } = play(today, { kind: 'scrap', at: 0 })

    expect(after.takings).toBe(1.2)
    expect(after.board).toEqual([null])
  })
})

describe('a day', () => {
  it('starts with what was left the night before', () => {
    const today = newDay({ game: 1, number: 2, jobsDone: 1, board: board('Teacup', null, 'Radio'), isUnlocked: false })

    expect(today.board).toHaveLength(25)
    expect(today.board.map(held => held && keyOf(held)).slice(0, 4)).toEqual(['tea-1', null, 'sound-2', null])
  })

  it('carries on the same after being put away and read back', () => {
    let straightThrough = newDay({ game: 7, number: 9, jobsDone: 6, board: [], isUnlocked: true })
    let putAway = straightThrough
    for (let turn = 0; turn < 25; turn++) {
      straightThrough = getOneOut(straightThrough)
      putAway = getOneOut(JSON.parse(JSON.stringify(putAway)) as Day)
    }

    expect(putAway).toEqual(straightThrough)
  })
})
