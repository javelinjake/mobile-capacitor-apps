import { describe, expect, it } from 'vitest'
import { AWAY, awayCard, comeBack, play, remindersFor } from '../src'
import { PAID, queueAt } from './queue-at'

const HOUR = 60 * 60

describe('leaving the app overnight', () => {
  it('stops on the doorstep of the next place', () => {
    // 1. Set up: a queue just short of the coast
    const evening = queueAt({ place: 3, people: 150_000, arrivals: 189 })
    // 2. Do one thing: go away for eight hours
    const morning = comeBack(evening, 8 * HOUR)
    // 3. Check: they waited for you
    expect(morning.people).toBe(159_999)
    expect(morning.place).toBe(3)
  })

  it('grows at a twentieth of its speed', () => {
    // 1. Set up: a slow queue with a long way to go
    const q = queueAt({ place: 4, people: 200_000, arrivals: 20 })
    // 2. Do one thing: go away for an hour
    const after = comeBack(q, HOUR)
    // 3. Check: an hour at one a second, not twenty
    expect(after.people).toBeCloseTo(203_600)
  })

  it('grows for eight hours and no more', () => {
    // 1. Set up: a slow queue with a long way to go
    const q = queueAt({ place: 4, people: 200_000, arrivals: 20 })
    // 2. Do one thing: go away for eight hours, and for a week
    const [night, week] = [comeBack(q, 8 * HOUR), comeBack(q, 7 * 24 * HOUR)]
    // 3. Check: the same
    expect(week).toEqual(night)
    expect(night.people).toBeGreaterThan(q.people)
  })

  it('doesn’t count as time played, and keeps taking money on the doorstep', () => {
    // 1. Set up: already on the doorstep
    const q = queueAt({ place: 2, people: 8_999, arrivals: 5, played: 900 })
    // 2. Do one thing: go away for an hour
    const after = comeBack(q, HOUR)
    // 3. Check: the time played hasn't moved, and the tin's fuller
    expect(after.played).toBe(900)
    expect(after.money).toBeGreaterThan(q.money)
  })

  it('does nothing once the queue has gone all the way round', () => {
    const q = queueAt({ place: 6, people: 70_000_000 })
    expect(comeBack(q, 8 * HOUR)).toBe(q)
  })
})

describe('the card about time away', () => {
  const before = queueAt({ place: 3, people: 62_569, arrivals: 189, money: 100 })

  it('says nothing about less than ten minutes', () => {
    expect(awayCard(before, comeBack(before, 599), 599, null)).toBeNull()
  })

  it('says how many joined, what’s in the tin, and that they’re on the doorstep', () => {
    // 1. Do one thing: go away for eight hours
    const card = awayCard(before, comeBack(before, 8 * HOUR), 8 * HOUR, null)!
    // 2. Check: the same numbers as the design
    expect(card.people).toBe(97_430)
    expect(card.money).toBeGreaterThan(0)
    expect(card.onDoorstep).toBe(true)
  })

  it('adds up if it hasn’t been read before they leave again', () => {
    // 1. Set up: an hour away, not read
    const once = comeBack(before, HOUR)
    const unread = awayCard(before, once, HOUR, null)
    // 2. Do one thing: go away for another two minutes
    const twice = comeBack(once, 120)
    const card = awayCard(once, twice, 120, unread)!
    // 3. Check: it covers both
    expect(card.seconds).toBe(HOUR + 120)
    expect(card.people).toBeCloseTo(twice.people - before.people)
  })
})

describe('the reminder', () => {
  it('knows what they’ll be able to afford, and when', () => {
    // 1. Set up: nothing affordable yet
    const q = queueAt({ place: 3, people: 24_102, arrivals: 33, takings: 0.5, money: 0, bought: ['urn', 'rope', 'hi-vis', 'biscuits', 'sign', 'kettle', 'uncle', 'bacon-rolls', 'tickets', 'chairs', 'loo'] })
    // 2. Do one thing: work out the reminders
    const [first, second, third] = remindersFor(q)
    // 3. Check: the cheapest comes first, at a moment when there's the money for it and not a minute sooner
    expect(first!.upgrade.id).toBe('loyalty-card')
    expect(comeBack(q, first!.after).money).toBeGreaterThanOrEqual(first!.upgrade.price)
    expect(comeBack(q, first!.after - AWAY.stepSeconds).money).toBeLessThan(first!.upgrade.price)
    // 4. Check: two at most
    expect(second!.after).toBeGreaterThanOrEqual(first!.after)
    expect(third).toBeUndefined()
  })

  it('says nothing about what they could already afford when they left', () => {
    const q = play(queueAt({ money: 1_000_000 }), 1, PAID)
    expect(remindersFor(q)).toEqual([])
  })
})
