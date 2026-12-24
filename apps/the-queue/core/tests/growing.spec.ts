import { describe, expect, it } from 'vitest'
import { buy, FREE_UNTIL_PLACE, grow, isWaitingToBePaidFor, newQueue, onSale, PLACES, play, tap, tapWorth, UPGRADES, waveOn } from '../src'
import { NOT_PAID, PAID, queueAt } from './queue-at'

describe('people joining', () => {
  it('brings the first one in about eight seconds', () => {
    // 1. Set up: three people outside a door
    const start = newQueue(0)
    // 2. Do one thing: wait nine seconds
    const later = play(start, 9, PAID)
    // 3. Check: there are four
    expect(Math.floor(later.people)).toBe(4)
  })

  it('makes each new person worth a little less than the last', () => {
    // 1. Set up: a queue, and one ten times as long
    const short = queueAt({ people: 100 })
    const long = queueAt({ people: 1000 })
    // 2. Do one thing: a second of trade
    const [a, b] = [grow(short, 1).money, grow(long, 1).money]
    // 3. Check: the long one takes more, but not ten times more
    expect(b).toBeGreaterThan(a)
    expect(b).toBeLessThan(a * 10)
  })

  it('is the same game twice', () => {
    // 1. Do one thing: play the same minute twice
    const minute = () => Array.from({ length: 600 }).reduce<ReturnType<typeof newQueue>>(q => play(q, 0.1, PAID), newQueue(0))
    // 2. Check: they match exactly
    expect(minute()).toEqual(minute())
  })
})

describe('saying it won’t be long now', () => {
  it('brings somebody every third tap to begin with', () => {
    // 1. Set up: three people
    let q = newQueue(0)
    // 2. Do one thing: say it three times, a second apart
    for (let time = 0; time < 3; time++)
      q = tap(q, 1, PAID)
    // 3. Check: one more person
    expect(Math.floor(q.people)).toBe(4)
  })

  it('counts one tap a second', () => {
    // 1. Set up: a busy queue
    const q = queueAt({ place: 3, people: 24_102, arrivals: 33 })
    // 2. Do one thing: tap again too soon
    // 3. Check: nothing happens, and it isn't a new queue
    expect(tap(q, 0.5, PAID)).toBe(q)
    // 4. Check: after a second, eleven more people join, as the button says
    expect(tap(q, 1, PAID).people).toBe(24_113)
    expect(tapWorth(q)).toBe(11)
  })
})

describe('buying', () => {
  it('has the three cheapest on sale, and lets you buy any of them', () => {
    // 1. Set up: enough for the dearest of the three
    const q = queueAt({ money: 20 })
    expect(onSale(q).map(one => one.name)).toEqual(['Urn', 'Rope and two posts', 'A man in hi-vis'])
    // 2. Do one thing: buy the man in hi-vis
    const after = buy(q, 'hi-vis')
    // 3. Check: the money's gone, people arrive 2.05 times faster, and biscuits take his place
    expect(after.money).toBe(2)
    expect(after.arrivals).toBeCloseTo(0.12 * 2.05)
    expect(onSale(after).map(one => one.name)).toEqual(['Urn', 'Rope and two posts', 'Biscuits'])
  })

  it('makes everyone spend half as much again', () => {
    // 1. Set up and do one thing: buy an urn
    const after = buy(queueAt({ money: 4 }), 'urn')
    // 2. Check: takings go up 1.55 times and arrivals stay as they were
    expect(after.takings).toBeCloseTo(0.05 * 1.55)
    expect(after.arrivals).toBe(0.12)
  })

  it('won’t sell what you can’t afford, what isn’t on sale, or the same thing twice', () => {
    // 1. Set up: £8, which isn't enough for a rope
    const q = queueAt({ money: 8 })
    // 2. Check: nothing changes
    expect(buy(q, 'rope')).toBe(q)
    expect(buy(queueAt({ money: 1000 }), 'sign').bought).toEqual([])
    const urn = buy(queueAt({ money: 1000 }), 'urn')
    expect(buy(urn, 'urn')).toBe(urn)
  })

  it('has 30 things to buy, half for people and half for money, dearer each time', () => {
    expect(UPGRADES).toHaveLength(30)
    expect(UPGRADES.filter(one => one.kind === 'people')).toHaveLength(15)
    expect(UPGRADES.map(one => one.price)).toEqual(UPGRADES.map(one => one.price).toSorted((a, b) => a - b))
  })
})

describe('getting to the next place', () => {
  it('moves on when the queue is long enough, and remembers when', () => {
    // 1. Set up: 39 people, and somebody coming
    const q = queueAt({ people: 39, arrivals: 1, played: 60 })
    // 2. Do one thing: wait a second
    const after = play(q, 1, PAID)
    // 3. Check: round the corner, 61 seconds in
    expect(after.place).toBe(1)
    expect(after.reached).toEqual([0, 61])
  })

  it('waits on the doorstep while something is open over the queue, then moves on', () => {
    // 1. Set up: nearly at the high street
    const q = queueAt({ place: 1, people: 590, arrivals: 5 })
    // 2. Do one thing: read the newspaper for a minute
    const reading = play(q, 60, { paid: true, held: true })
    // 3. Check: one person short, still taking money
    expect(reading.place).toBe(1)
    expect(reading.people).toBe(599)
    expect(reading.money).toBeGreaterThan(q.money)
    // 4. Check: put it down, and the queue moves on
    expect(play(reading, 1, PAID).place).toBe(2)
  })

  it('stops for good at 70 million', () => {
    // 1. Set up: seconds from the end
    const q = queueAt({ place: 5, people: 69_999_990, arrivals: 25_000 })
    // 2. Do one thing: a second goes by
    const round = play(q, 1, PAID)
    // 3. Check: exactly 70 million, and nothing more grows, pays or joins
    expect(round.people).toBe(70_000_000)
    expect(round.place).toBe(6)
    expect(play(round, 100, PAID)).toBe(round)
    expect(tap(round, 100, PAID)).toBe(round)
  })
})

describe('the coast, before it’s paid for', () => {
  it('stops at 159,999 and keeps taking money', () => {
    // 1. Set up: nearly at the sea, and not paid
    const q = queueAt({ place: 3, people: 159_900, arrivals: 189, takings: 0.4 })
    // 2. Do one thing: wait ten minutes
    const after = play(q, 600, NOT_PAID)
    // 3. Check: stopped, with more money
    expect(after.people).toBe(159_999)
    expect(after.place).toBe(3)
    expect(after.money).toBeGreaterThan(q.money)
    expect(isWaitingToBePaidFor(after, false)).toBe(true)
    // 4. Check: waving them on does nothing until it's paid for
    expect(waveOn(after, NOT_PAID)).toBe(after)
    expect(waveOn(after, PAID).place).toBe(4)
  })

  it('has everything before it for nothing', () => {
    // 1. Set up: a new queue that never pays
    let q = newQueue(0)
    // 2. Do one thing: leave it running for two hours, buying the cheapest thing whenever there's money
    for (let second = 0; second < 7200; second++) {
      q = play(q, 1, NOT_PAID)
      const next = onSale(q)[0]!
      q = buy(q, next.id)
    }
    // 3. Check: they got to the end of the bypass, buying all the way
    expect(q.place).toBe(FREE_UNTIL_PLACE - 1)
    expect(q.people).toBe(PLACES[FREE_UNTIL_PLACE]!.people - 1)
    expect(q.bought.length).toBeGreaterThanOrEqual(16)
  })
})
