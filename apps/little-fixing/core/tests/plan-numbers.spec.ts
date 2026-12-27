import { describe, expect, it } from 'vitest'
import { findPiece, plans, printsFor } from '../src'

/** What `rules/plans.json` asks for, taken as a whole. How long it all takes is in `simulate-plans.spec.ts`. */

describe('what the board asks for', () => {
  it('begins with three that are cheap, and gets a little dearer each time after that', () => {
    // 1. Set up: the twelve, in the order they are pinned up
    const costs = plans.map(({ money }) => money)

    // 2. Do one thing: add up the first three, and see how much more each of the rest is than the one before
    const early = costs.slice(0, 3).reduce((sum, pounds) => sum + pounds, 0)
    const steps = costs.slice(1).map((pounds, index) => pounds - costs[index]!)

    // 3. Check: the first three together cost less than the fourth, and nothing is cheaper than the one before it
    expect(early).toBeLessThan(costs[3]!)
    expect(steps.every(step => step > 0)).toBe(true)
  })

  it('is never the same printing twice, nor a heap of one thing', () => {
    // 1. Set up: how many of each piece every plan wants
    const wanted = plans.map(({ id, pieces }) => ({ id, pieces, all: printsFor({ pieces }) }))

    // 2. Do one thing: look for two that want the same pieces, for one that is mostly one piece, and for a piece nobody drew up
    const sorts = new Set(wanted.map(({ pieces }) => Object.keys(pieces).toSorted().join()))
    const heaps = wanted.filter(({ pieces, all }) => Math.max(...Object.values(pieces)) > all * 2 / 3)
    const strangers = wanted.flatMap(({ pieces }) => Object.keys(pieces)).filter(piece => !findPiece(piece))

    // 3. Check: twelve different lists, no heaps and no strangers
    expect(sorts.size).toBe(plans.length)
    expect(heaps).toEqual([])
    expect(strangers).toEqual([])
  })

  it('has something in every plan after the bench that no other plan wants', () => {
    // 1. Set up: every piece, and the plans that want it
    const wanting = (piece: string) => plans.filter(({ pieces }) => piece in pieces).length

    // 2. Do one thing: look in each plan for a piece of its own
    const without = plans.filter(({ pieces }) => !Object.keys(pieces).some(piece => wanting(piece) === 1)).map(({ id }) => id)

    // 3. Check: only the bench is made of nothing but plain pieces
    expect(without).toEqual(['bench'])
  })
})
