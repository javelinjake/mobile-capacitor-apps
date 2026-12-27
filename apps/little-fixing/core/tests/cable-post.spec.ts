import type { Slip } from '../src/rules/deliveries'
import { describe, expect, it } from 'vitest'
import { orderPlaced, whenItIs } from '../src/play/ordering'
import { sleepsInUntil } from '../src/play/sleeping-in'
import { wake } from '../src/play/waking'
import { whatsOn } from '../src/play/whats-on'
import { passTime, sleep } from '../src/rules/day'
import { CABLE_POST, comesAt, onTheStep, PATS_VAN, placeOrder } from '../src/rules/deliveries'
import { village } from '../src/rules/village'
import { scenes } from '../src/story/scenes'
import { cableCame } from '../src/story/told'
import { saveWith } from './save-with'

/** The day after Great Wobbling stood still, with money for three spools. */
const rewarded = saveWith({ day: 60, minute: 600, cash: 200, open: ['home', 'street'], seen: [PATS_VAN], rewards: [CABLE_POST] })
const THREE: Slip = { spools: { PLA: 3 }, finishes: {} }

describe('post by cable car', () => {
  it('brings what you order at 4:59 at seven the same evening, and what you order at five the evening after', () => {
    // 1. Set up: the last minute before the post goes, and the minute it does
    const minutes = [16 * 60 + 59, 17 * 60]

    // 2. Do one thing: order at each, and wait for seven
    const orders = minutes.map(minute => placeOrder(village, { ...rewarded, minute }, THREE))
    const atSeven = orders.map(save => [-1, 0].map(minute => onTheStep({ ...save, minute: 19 * 60 + minute }).length))

    // 3. Check: the first is on the step at seven and not a minute sooner. The other comes at seven the day after
    expect(orders.map(({ deliveries: [parcel] }) => [parcel!.day, parcel!.minute])).toEqual([[60, 1140], [61, 1140]])
    expect(atSeven).toEqual([[0, 1], [0, 0]])
  })

  it('leaves the van as it was for anybody who has not been up there', () => {
    // 1. Set up: the same two minutes, without the reward
    const minutes = [16 * 60 + 59, 17 * 60]

    // 2. Do one thing: ask when it would come
    const comes = minutes.map(minute => comesAt(village, { ...rewarded, minute, rewards: [] }))

    // 3. Check: first thing tomorrow, and first thing the day after
    expect(comes).toEqual([{ day: 61 }, { day: 62 }])
  })

  it('says so everywhere it says when: as you order, on the calendar, and in the words for the day', () => {
    // 1. Set up: an order in at ten in the morning
    const { save, says } = orderPlaced(village, rewarded, THREE)

    // 2. Do one thing: read what it says as you order, what today’s page has on it, and the words for each evening
    const today = whatsOn(village, save, 60).filter(({ kind }) => kind === 'parcel')
    const words = [60, 61, 63].map(day => whenItIs(60, { day, minute: 1140 }))

    // 3. Check: this evening at seven, every time
    expect(says[0]!.words).toBe('That’s in for the cable car, and paid for. It’ll be on your step this evening, at seven.')
    expect(today).toEqual([{ kind: 'parcel', count: 1, isHere: false, minute: 1140 }])
    expect(words).toEqual(['this evening', 'tomorrow evening', 'on Sunday evening'])
  })

  it('is there while the day goes by, and tells you in the morning if you had gone to bed first', () => {
    // 1. Set up: an order in at ten, and one put in at half past five, a day before you go to bed early
    const save = placeOrder(village, rewarded, THREE)
    const late = placeOrder(village, { ...rewarded, minute: 1050 }, THREE)

    // 2. Do one thing: let the first day run on to five past seven, and go to bed at six on the evening the second one is due
    const evening = passTime(village, save, 545)
    const early = { ...late, day: 61, minute: 1080, seen: [...late.seen, ...scenes.map(({ id }) => id)] }
    const morning = wake(village, early, sleep(village, early), 'slept')

    // 3. Check: one is on the step by itself, and the other is there when you wake up, and says how it came
    expect(onTheStep(evening)).toHaveLength(1)
    expect(morning.says).toContainEqual(cableCame[0])
  })

  it('is worth getting up for on the day it comes', () => {
    // 1. Set up: a parcel due at seven this evening
    const save = placeOrder(village, rewarded, THREE)

    // 2. Do one thing: ask the bed for a lie-in
    const until = sleepsInUntil(village, save)

    // 3. Check: it does not offer one, or you would sleep through it
    expect(until).toBeNull()
  })
})
