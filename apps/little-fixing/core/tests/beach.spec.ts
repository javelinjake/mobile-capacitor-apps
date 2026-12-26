import type { Save, Tub } from '../src'
import { describe, expect, it } from 'vitest'
import { addFinish, beachRules, bits, BITS_A_GO, canSort, comesOutEven, decodeSave, lyingAt, lyingOn, onTheBelt, pickUpFromBeach, putInTub, rooms, weatherOn, windBeach } from '../src'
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

    // 2. Do one thing: look at dawn, then at the next day, somebody else’s village and the sandbank, and then again at night
    const [first, , elsewhere, , last] = [save, { ...save, day: 38 }, { ...save, seed: save.seed + 1 }, save, { ...save, minute: 1300, cash: 9 }]
      .map((at, index) => JSON.stringify(lyingOn(at, index === 3 ? 'sandbank' : 'tideline').map((washed, spot) => [spot, washed])))

    // 3. Check: this morning never changes, no other village has the same one, and there is more than one kind of morning
    expect(last).toEqual(first)
    expect(elsewhere).not.toEqual(first)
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

  it('has five or six things on the sandbank, and nine after a windy night', () => {
    // 1. Set up: a month of mornings in forty villages
    const mornings = SEEDS.flatMap(seed => Array.from({ length: 28 }, (_, day) => saveWith({ seed, day: day + 5 })))

    // 2. Do one thing: count what is there on each, after a windy night and after any other
    const counts = [true, false].map(isWindy => [...new Set(mornings.filter(save => (weatherOn(save) === 'wind') === isWindy).map(save => lyingOn(save, 'sandbank').length))].sort())

    // 3. Check: always nine when it blew, and five or six when it did not
    expect(counts).toEqual([[9], [5, 6]])
  })

  it('leaves something of every kind there is to sort, in the end', () => {
    // 1. Set up: a month of mornings in forty villages
    const mornings = SEEDS.flatMap(seed => Array.from({ length: 28 }, (_, day) => saveWith({ seed, day: day + 5 })))

    // 2. Do one thing: note every kind of bit there is on any of them
    const kinds = new Set(mornings.flatMap(save => lyingOn(save, 'tideline')).flatMap(washed => 'bit' in washed ? [washed.bit] : []))

    // 3. Check: all of them
    expect([...kinds].sort()).toEqual(bits.map(({ id }) => id).sort())
  })

  it('has as many places on each map as the rules think there are', () => {
    // 1. Set up: the two beaches
    const beaches = ['tideline', 'sandbank'] as const

    // 2. Do one thing: count the places on each map where something can be lying
    const places = beaches.map(beach => rooms[beach].things.filter(({ use }) => use.kind === 'washed-up').length)

    // 3. Check: the same as in the numbers, so nothing is ever left where nobody can get to it
    expect(places).toEqual(beaches.map(beach => beachRules[beach].spots))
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
    // 1. Set up: a full bag in forty villages, for each of the first two hundred goes in every one
    const bags = SEEDS.flatMap(seed => Array.from({ length: 200 }, (_, wound) => saveWith({ seed, beach: { day: 20, taken: [], bits: 10, wound } })))

    // 2. Do one thing: see what comes along the belt for each
    const belts = bags.map(onTheBelt)

    // 3. Check: ten each, no more than two alike, all three tubs wanted, and no different the second time
    expect(belts.every(belt => belt.length === 10 && new Set(belt.map(({ tub }) => tub)).size === 3)).toBe(true)
    expect(Math.max(...belts.flatMap(belt => belt.map(bit => belt.filter(({ id }) => id === bit.id).length)))).toBeLessThanOrEqual(2)
    expect(bags.map(onTheBelt)).toEqual(belts)
  })

  it('keeps the same ten on the belt, and what is in the tubs, however long you leave it and whatever you pick up', () => {
    // 1. Set up: four bits in their tubs, out of ten
    const save = withBits(10)
    const four = sorted(save).slice(0, 4)
    const left = four.reduce(putInTub, save)

    // 2. Do one thing: pick up another bit, let a week go by, and open the game again
    const read = decodeSave(village, JSON.stringify({ ...left, day: 27, beach: { ...left.beach, day: 27, bits: 11 } }))
    const back = read.ok ? read.value : save

    // 3. Check: the same ten, the same four put away, and no bits gone
    expect(onTheBelt(back)).toEqual(onTheBelt(save))
    expect(back.beach.tubs).toEqual(four)
    expect(back.beach.bits).toBe(11)
  })

  it('winds them when the tenth goes in its tub, and has a different ten for next time', () => {
    // 1. Set up: twenty bits, with nine of the first ten in their tubs
    const save = withBits(20)
    const nine = sorted(save).slice(0, 9).reduce(putInTub, save)

    // 2. Do one thing: put the last one in
    const after = putInTub(nine, sorted(save).at(-1)!)

    // 3. Check: nothing made until the tenth, then three prints, empty tubs, and not the same ten again
    expect([nine.finishes.beach, nine.beach.bits]).toEqual([0, 20])
    expect([after.finishes.beach, after.beach.bits, after.beach.tubs]).toEqual([3, 10, undefined])
    expect(onTheBelt(after)).not.toEqual(onTheBelt(save))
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
    // 1. Set up: nine bits, and ten with only nine of them sorted
    const short = withBits(9)
    const full = withBits(10)

    // 2. Do one thing: try to wind both
    const after = [windBeach(short, sorted(short)), windBeach(full, sorted(full).slice(1)), putInTub(short, 'tops')]

    // 3. Check: the very same saves, and no tub will take anything before there are ten
    expect(after[0]).toBe(short)
    expect(after[2]).toBe(short)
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
