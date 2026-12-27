import { describe, expect, it } from 'vitest'
import { regattaGame as game } from '../src'

/** Toy boats: that thinking wins it, that no hull is the best one, and that it is worth watching. */

const DAY = 27
const villages = Array.from({ length: 120 }, (_, seed) => ({ seed, day: DAY }))
const neverMind = { hull: 'long', weight: 'middle' } as const

describe('the Regatta', () => {
  it('gives the cup to anybody who asks Mags and looks at the flag, whatever the water', () => {
    // 1. Set up: a hundred and twenty villages, and the right boat for the water in each
    const days = villages.map(save => ({ save, regatta: game.regattaFor(save) }))

    // 2. Do one thing: sail all three heats with the sail the flag asks for
    const went = days.map(({ save, regatta }) => game.howItWent(save, regatta, game.bestFor(regatta.water), regatta.winds.map(game.sailFor)))

    // 3. Check: first, every time
    expect(new Set(went.map(({ went: how, place }) => `${how} ${place}`))).toEqual(new Set(['cup 1']))
  })

  it('has a hull that is best for each kind of water, and none that is best on all of them', () => {
    // 1. Set up: a heat on each kind of water, with the weight and the sail right
    const { winds, others, name } = game.regattaFor(villages[0]!)
    const wellSet = (water: game.Water, hull: game.HullId) => game.wellSet({ water, winds, others, name }, 'behind', { hull, weight: game.bestFor(water).weight }, 'out')

    // 2. Do one thing: put the three hulls in order on each
    const best = game.WATERS.map(water => game.HULLS.toSorted((one, other) => wellSet(water, other) - wellSet(water, one)))

    // 3. Check: a different one first on every water, and a different one last
    expect(new Set(best.map(([first]) => first)).size).toBe(3)
    expect(new Set(best.map(order => order.at(-1))).size).toBe(3)
    expect(best.every(([first, second], water) => wellSet(game.WATERS[water]!, first!) > wellSet(game.WATERS[water]!, second!))).toBe(true)
  })

  it('gives the chips to a boat that is wrong in every way there is', () => {
    // 1. Set up: the worst boat and the worst sail in every village
    const days = villages.map(save => ({ save, regatta: game.regattaFor(save) }))
    const worst = (regatta: game.Regatta, wind: game.Wind) => game.HULLS.flatMap(hull => game.WEIGHTS.flatMap(weight => game.SAILS.map(sail => ({ boat: { hull, weight }, sail, score: game.wellSet(regatta, wind, { hull, weight }, sail) })))).reduce((low, one) => one.score < low.score ? one : low)

    // 2. Do one thing: sail them
    const went = days.map(({ save, regatta }) => {
      const picked = regatta.winds.map(wind => worst(regatta, wind))
      return game.howItWent(save, regatta, picked[0]!.boat, picked.map(({ sail }) => sail)).went
    })

    // 3. Check: last, every time, so the chips are there to be had
    expect(new Set(went)).toEqual(new Set(['chips']))
  })

  it('forgives one thing wrong, and is nobody’s for getting two', () => {
    // 1. Set up: the right boat, but the sail half out all day, and the wrong hull with the sail right
    const days = villages.map(save => ({ save, regatta: game.regattaFor(save) }))

    // 2. Do one thing: sail both in every village
    const lazySail = days.map(({ save, regatta }) => game.howItWent(save, regatta, game.bestFor(regatta.water), ['half', 'half', 'half']).place!)
    const wrongHull = days.map(({ save, regatta }) => game.howItWent(save, regatta, { hull: game.HULLS.find(hull => hull !== game.bestFor(regatta.water).hull)!, weight: 'middle' }, regatta.winds.map(game.sailFor)).place!)

    // 3. Check: never last, and mostly in the first half
    expect(Math.max(...lazySail, ...wrongHull)).toBeLessThan(6)
    expect(lazySail.filter(place => place <= 3).length).toBeGreaterThan(villages.length * 0.8)
    expect(wrongHull.filter(place => place <= 3).length).toBeGreaterThan(villages.length * 0.6)
  })

  it('has the wind from ahead, across and behind, once each, and other water and other flags another year', () => {
    // 1. Set up: every village this year and next
    const now = villages.map(game.regattaFor)
    const next = villages.map(({ seed }) => game.regattaFor({ seed, day: DAY + 84 }))

    // 2. Do one thing: count the flags, and the villages where nothing is different
    const flags = now.map(({ winds }) => new Set(winds).size)
    const same = now.filter(({ water, winds }, index) => water === next[index]!.water && winds.join() === next[index]!.winds.join())

    // 3. Check: all three kinds, everywhere, and next year is hardly ever the same
    expect(new Set(flags)).toEqual(new Set([game.HEATS]))
    expect(same.length).toBeLessThan(villages.length * 0.15)
  })

  it('has every boat go forwards all the way, start with the rest, and get in when it said it would', () => {
    // 1. Set up: a heat in each village
    const boats = villages.flatMap(save => game.heatFor(save, game.regattaFor(save), 0, neverMind, 'half').boats)

    // 2. Do one thing: look at each of them forty times on the way down
    const paths = boats.map(boat => Array.from({ length: 41 }, (_, step) => game.alongAt(boat, boat.seconds * step / 40)))

    // 3. Check: from nought to one, and never backwards
    expect(paths.every(path => Math.abs(path[0]!) < 1e-9 && Math.abs(path.at(-1)! - 1) < 1e-9)).toBe(true)
    expect(paths.filter(path => path.some((far, step) => step > 0 && far < path[step - 1]! - 1e-9))).toEqual([])
  })

  it('has somebody else in front for a while in nearly every heat, and always finishes in the order they come in', () => {
    // 1. Set up: a heat in each village
    const heats = villages.map(save => game.heatFor(save, game.regattaFor(save), 1, neverMind, 'half'))

    // 2. Do one thing: see who is leading at every quarter of a second
    const leaders = heats.map(heat => new Set(Array.from({ length: 48 }, (_, step) => game.orderAt(heat, 1 + step / 4)[0])))
    const ends = heats.map(heat => game.orderAt(heat, game.lastIn(heat)).join() === heat.boats.map(({ who }) => who).join())

    // 3. Check: the lead changes hands, and the end is the end
    expect(leaders.filter(({ size }) => size > 1).length).toBeGreaterThan(villages.length * 0.8)
    expect(ends).not.toContain(false)
  })

  it('has five things to say about each heat, in order, and ends with whoever won', () => {
    // 1. Set up: a heat in each village
    const heats = villages.map(save => game.heatFor(save, game.regattaFor(save), 2, neverMind, 'in'))

    // 2. Do one thing: ask what happened
    const told = heats.map(game.momentsOf)

    // 3. Check: off, who leads, who is last, who is nearly there, and who is home, two seconds apart or more
    expect(new Set(told.map(moments => moments.map(({ kind }) => kind).join()))).toEqual(new Set(['off,leads,last,near,home']))
    expect(told.every((moments, index) => moments.at(-1)!.who === heats[index]!.boats[0]!.who)).toBe(true)
    expect(told.every(moments => moments.every(({ from }, index) => index === 0 || from - moments[index - 1]!.from > 2))).toBe(true)
  })

  it('is finished for you when you wander off, with the sail half out', () => {
    // 1. Set up: the right boat, and a first heat set to the flag
    const save = villages[3]!
    const regatta = game.regattaFor(save)
    const boat = game.bestFor(regatta.water)
    const [first] = regatta.winds.map(game.sailFor)

    // 2. Do one thing: go after one heat
    const went = game.howItWent(save, regatta, boat, [first!])

    // 3. Check: the same as if you had stayed, and put it half out twice
    expect(went).toEqual(game.howItWent(save, regatta, boat, [first!, 'half', 'half']))
    expect(went.answer).toBe(boat.hull)
  })

  it('adds up to six, five, four, three, two and one a heat, with everybody in it once', () => {
    // 1. Set up: two heats of one village
    const save = villages[8]!
    const regatta = game.regattaFor(save)

    // 2. Do one thing: add them up
    const after = game.standings(save, regatta, neverMind, ['in', 'out'])

    // 3. Check: six boats, twenty-one points a heat, the most at the top
    expect(new Set(after.map(({ who }) => who)).size).toBe(6)
    expect(after.reduce((sum, { points }) => sum + points, 0)).toBe(42)
    expect(after.map(({ points }) => points)).toEqual(after.map(({ points }) => points).toSorted((one, other) => other - one))
  })

  it('puts whoever did better in the last heat in front, when two have the same points', () => {
    // 1. Set up: every village after three heats, and what order they came in at the end of the last
    const days = villages.map(save => ({ save, regatta: game.regattaFor(save) }))
    const sails = ['half', 'half', 'half'] as const

    // 2. Do one thing: find everybody who is level with whoever is above them
    const level = days.flatMap(({ save, regatta }) => {
      const last = game.heatFor(save, regatta, 2, neverMind, 'half').boats.map(({ who }) => who)
      const table = game.standings(save, regatta, neverMind, sails)
      return table.flatMap(({ who, points }, index) => table[index - 1]?.points === points ? [last.indexOf(who) - last.indexOf(table[index - 1]!.who)] : [])
    })

    // 3. Check: it happens, and the one above was always the one in front
    expect(level.length).toBeGreaterThan(20)
    expect(Math.min(...level)).toBeGreaterThan(0)
  })

  it('has another kind of water every year, and all three of them in three years', () => {
    // 1. Set up: every village, for three years running
    const years = villages.map(({ seed }) => [0, 84, 168].map(later => game.regattaFor({ seed, day: DAY + later }).water))

    // 2. Do one thing: count the kinds of water in each
    const kinds = years.map(waters => new Set(waters).size)

    // 3. Check: three, everywhere, and they do not all begin with the same one
    expect(new Set(kinds)).toEqual(new Set([3]))
    expect(new Set(years.map(([first]) => first)).size).toBe(3)
  })
})

describe('the cup', () => {
  it('is in your room until the next Regatta, when it goes back on the table for somebody to win', () => {
    // 1. Set up: the year you won it, winning it again, and years when you did not win it, or only have so far
    const won = { regatta: { year: 1, went: 'cup' } }
    const again = { regatta: { year: 2, went: 'cup' } }
    const winning = { regatta: { year: 1, went: 'cup', isGoing: true as const } }

    // 2. Do one thing: look at the top of the cupboard on each of these mornings
    const seen = [
      game.hasTheCup({ day: DAY + 1, bigDays: won }),
      game.hasTheCup({ day: DAY + 83, bigDays: won }),
      game.hasTheCup({ day: DAY + 84, bigDays: won }),
      game.hasTheCup({ day: DAY + 84, bigDays: again }),
      game.hasTheCup({ day: DAY + 1, bigDays: { regatta: { year: 1, went: 'placed' } } }),
      game.hasTheCup({ day: DAY, bigDays: winning }),
      game.hasTheCup({ day: DAY, bigDays: {} }),
    ]

    // 3. Check: there all year, gone on the day, back if you win it again, and never there if you did not
    expect(seen).toEqual([true, true, false, true, false, false, false])
  })

  it('does not come back by itself when you miss the next one, because somebody else has won it', () => {
    // 1. Set up: somebody who won the first, and has not been to one since
    const won = { regatta: { year: 1, went: 'cup' } }

    // 2. Do one thing: look at the cupboard the day after the second, that winter, and after the third
    const seen = [DAY + 85, DAY + 84 + 40, DAY + 169].map(day => game.hasTheCup({ day, bigDays: won }))

    // 3. Check: not there
    expect(seen).toEqual([false, false, false])
  })
})
