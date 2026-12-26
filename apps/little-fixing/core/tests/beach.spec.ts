import type { Save, Tub } from '../src'
import { describe, expect, it } from 'vitest'
import { addFinish, BITS_A_GO, canSort, comesOutEven, decodeSave, lyingAt, lyingOn, onTheBelt, pickUpFromBeach, weatherOn, windBeach } from '../src'
import { TUBS } from '../src/rules/beach'
import { village } from '../src/rules/village'
import { saveWith } from './save-with'

const SEEDS = Array.from({ length: 40 }, (_, index) => index + 1)
/** An ordinary morning, and one after a windy night, in whichever village has them. */
const morningWith = (weather: string, day = 37): Save => saveWith({ day, seed: SEEDS.find(seed => weatherOn({ seed, day }) === weather)! })
const spotsWithSomething = (save: Save) => Array.from({ length: 14 }, (_, spot) => spot).filter(spot => lyingAt(save, 'tideline', spot))
/** All ten in the right tub, and then this many in the wrong one. */
function sorted(save: Save, wrong = 0): Tub[] {
  return onTheBelt(save).map(({ tub }, index) => index < wrong ? TUBS.find(other => other !== tub)! : tub)
}

describe('the tideline', () => {
  it('has the same things in the same places however often you come back, and other things the next day', () => {
    // 1. Set up: a morning
    const save = morningWith('dry')

    // 2. Do one thing: look three times, with another day in between
    const [first, , third] = [save, { ...save, day: 38 }, { ...save }].map(at => lyingOn(at, 'tideline'))

    // 3. Check: this morning never changes, and there is more than one kind of morning
    expect(third).toEqual(first)
    expect(new Set(SEEDS.map(day => JSON.stringify(spotsWithSomething({ ...save, day: day + 4 })))).size).toBeGreaterThan(30)
  })

  it('has three to five things on it, and eight after a windy night', () => {
    // 1. Set up: a month of mornings in forty villages
    const mornings = SEEDS.flatMap(seed => Array.from({ length: 28 }, (_, day) => saveWith({ seed, day: day + 5 })))

    // 2. Do one thing: count what is there on each
    const counts = mornings.map(save => ({ isWindy: weatherOn(save) === 'wind', count: lyingOn(save, 'tideline').length }))

    // 3. Check: always eight when it blew, and three, four or five when it did not
    expect([...new Set(counts.filter(({ isWindy }) => isWindy).map(({ count }) => count))]).toEqual([8])
    expect([...new Set(counts.filter(({ isWindy }) => !isWindy).map(({ count }) => count))].sort()).toEqual([3, 4, 5])
  })

  it('leaves what you picked up picked up, even when the game is shut and opened again', () => {
    // 1. Set up: a morning, and the first thing on it
    const save = morningWith('wind')
    const [spot, ...others] = spotsWithSomething(save)

    // 2. Do one thing: pick it up, twice, and read the save back
    const after = pickUpFromBeach(save, 'tideline', spot!)
    const again = pickUpFromBeach(after, 'tideline', spot!)
    const read = decodeSave(village, JSON.stringify(after))

    // 3. Check: it is gone and the others are not, and the second go changed nothing at all
    expect(spotsWithSomething(after)).toEqual(others)
    expect(again).toBe(after)
    expect(read).toEqual({ ok: true, value: after })
  })

  it('puts out new things tomorrow, and keeps what is in your bag', () => {
    // 1. Set up: a morning picked clean
    const save = morningWith('wind')
    const clean = spotsWithSomething(save).reduce((now, spot) => pickUpFromBeach(now, 'tideline', spot), save)

    // 2. Do one thing: come back the next day
    const tomorrow = { ...clean, day: clean.day + 1 }

    // 3. Check: nothing left today, things there tomorrow, and the bits still in the bag
    expect(lyingOn(clean, 'tideline')).toEqual([])
    expect(lyingOn(tomorrow, 'tideline').length).toBeGreaterThanOrEqual(3)
    expect(tomorrow.beach.bits).toBeGreaterThanOrEqual(7)
  })

  it('has better things further out: more of them, and each worth two bits', () => {
    // 1. Set up: forty mornings, and one bit from each beach
    const mornings = SEEDS.map(seed => saveWith({ seed, day: 12 }))
    const total = (where: 'tideline' | 'sandbank') => mornings.reduce((sum, save) => sum + lyingOn(save, where).length, 0)
    const save = mornings[0]!
    const bitOn = (where: 'tideline' | 'sandbank') => Array.from({ length: 11 }, (_, spot) => spot).find(spot => 'bit' in (lyingAt(save, where, spot) ?? {}))!

    // 2. Do one thing: pick up one bit on each
    const [near, far] = (['tideline', 'sandbank'] as const).map(where => pickUpFromBeach(save, where, bitOn(where)).beach.bits)

    // 3. Check: the sandbank wins both ways
    expect(total('sandbank')).toBeGreaterThan(total('tideline'))
    expect([near, far]).toEqual([1, 2])
  })
})

describe('sorting', () => {
  const withBits = (bits: number, seed = 1) => saveWith({ seed, day: 20, beach: { day: 20, taken: [], bits } })

  it('starts at ten bits and not before', () => {
    // 1. Set up: nine in your bag, and ten
    const bags = [withBits(BITS_A_GO - 1), withBits(BITS_A_GO)]

    // 2. Do one thing: ask whether there is enough
    const answers = bags.map(canSort)

    // 3. Check: only with ten
    expect(answers).toEqual([false, true])
  })

  it('has some for every tub in every ten, and the same ten when you shut the page and come back', () => {
    // 1. Set up: a full bag in forty villages
    const bags = SEEDS.map(seed => withBits(10, seed))

    // 2. Do one thing: see what comes along the belt for each
    const belts = bags.map(onTheBelt)

    // 3. Check: ten each, no more than two alike, all three tubs wanted, and no different the second time
    expect(belts.every(belt => belt.length === 10 && new Set(belt.map(({ tub }) => tub)).size === 3)).toBe(true)
    expect(Math.max(...belts.flatMap(belt => belt.map(bit => belt.filter(({ id }) => id === bit.id).length)))).toBeLessThanOrEqual(2)
    expect(bags.map(onTheBelt)).toEqual(belts)
  })

  it('winds ten bits, seven of them right, into three even prints', () => {
    // 1. Set up: thirteen bits, and three of the ten to go in the wrong tub
    const save = withBits(13)

    // 2. Do one thing: wind them
    const after = windBeach(save, sorted(save, 3))

    // 3. Check: three prints of Beach, nothing lumpy, and three bits still in the bag
    expect([after.finishes.beach, after.beach.lumpy, after.beach.bits]).toEqual([3, undefined, 3])
    expect(comesOutEven(7)).toBe(true)
  })

  it('winds ten bits, six of them right, into three lumpy ones, because a bad go still makes something', () => {
    // 1. Set up: ten bits, and four of them to go in the wrong tub
    const save = withBits(10)

    // 2. Do one thing: wind them
    const after = windBeach(save, sorted(save, 4))

    // 3. Check: as many prints as a good go makes, and all three are lumpy
    expect([after.finishes.beach, after.beach.lumpy]).toEqual([3, 3])
    expect(comesOutEven(6)).toBe(false)
  })

  it('does nothing with too few bits, or with some of them still on the belt', () => {
    // 1. Set up: nine bits, and ten with only nine in tubs
    const short = withBits(9)
    const full = withBits(10)

    // 2. Do one thing: try to wind both
    const after = [windBeach(short, sorted(short)), windBeach(full, sorted(full).slice(1))]

    // 3. Check: the very same saves
    expect(after[0]).toBe(short)
    expect(after[1]).toBe(full)
  })

  it('goes on the same rack as Beach from the shop', () => {
    // 1. Set up: a bought spool with two prints left, and ten bits
    const save = { ...addFinish(village, withBits(10), 'beach', 2) }

    // 2. Do one thing: wind three more
    const after = windBeach(save, sorted(save))

    // 3. Check: five
    expect(after.finishes.beach).toBe(5)
  })
})
