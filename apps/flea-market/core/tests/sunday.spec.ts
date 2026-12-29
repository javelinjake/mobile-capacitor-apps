import type { Move } from '../src'
import { addDays, weekday } from '@ld/utils/date/local-time'
import { describe, expect, it } from 'vitest'
import { compareFairs, decodeSave, fairOpened, fairPackedUp, fairTapped, favouredOn, isOnSomewhere, isSunday, lastSunday, lookAt, newSave, nextSunday, playFair, readMoves, resultOf, startFair, themeOf, unlock, writeMoves } from '../src'
import { unseal } from '../src/day/sealed'

const SUNDAY = '2026-12-27'
const vanTaps = (many: number): Move[] => Array.from({ length: many }, () => ({ kind: 'van' }))

describe('the Sunday fair', () => {
  it('is the same for two people on the same Sunday', () => {
    const [mine, yours] = [playFair(SUNDAY, vanTaps(20)), playFair(SUNDAY, vanTaps(20))]

    expect(mine).toEqual(yours)
  })

  it('is different the next Sunday', () => {
    expect(startFair(SUNDAY)).not.toEqual(startFair(nextSunday(SUNDAY)))
  })

  it('starts with an empty stall in the finished hall', () => {
    const { van, board, boxes } = lookAt(startFair(SUNDAY))

    expect({ van, boxes, things: board.filter(Boolean).length }).toEqual({ van: 46, boxes: 0, things: 0 })
  })

  it('has fifteen themes before one comes round again, and never the same line two weeks running', () => {
    const sundays = Array.from({ length: 16 }, (_, week) => addDays(SUNDAY, week * 7))
    const themes = sundays.map(themeOf)

    expect(themes[0]).toBe('Clocks and candles')
    expect(new Set(themes).size).toBe(15)
    expect(themes[15]).toBe(themes[0])
    for (const sunday of sundays.slice(1))
      expect(favouredOn(sunday).filter(line => favouredOn(addDays(sunday, -7)).includes(line))).toEqual([])
  })

  it('brings more of the week’s two lines out of the van', () => {
    const outOfTheVan = Array.from({ length: 60 }, (_, week) => addDays(SUNDAY, week * 7)).flatMap((sunday) => {
      const { board } = unseal(playFair(sunday, vanTaps(25))!)
      return board.map(held => favouredOn(sunday).includes(held!.line))
    })

    expect(outOfTheVan.filter(Boolean).length / outOfTheVan.length).toBeGreaterThan(0.5)
  })

  it('works out the takings from what was done', () => {
    const day = playFair(SUNDAY, [...vanTaps(3), { kind: 'scrap', at: 0 }])!

    expect(resultOf(day)).toMatchObject({ sold: 0, best: null, tookEveryFirstOffer: false })
    expect(resultOf(day).takings).toBeGreaterThan(0)
  })

  it('turns down a list of moves that couldn’t have happened', () => {
    expect(playFair(SUNDAY, [{ kind: 'scrap', at: 0 }])).toBeNull()
    expect(playFair(SUNDAY, [{ kind: 'take', at: 0, place: 0 }])).toBeNull()
    expect(playFair(SUNDAY, vanTaps(47))).toBeNull()
  })

  it('is written down as a short piece of text, and read back the same', () => {
    const moves: Move[] = [{ kind: 'van' }, { kind: 'put', from: 12, to: 3 }, { kind: 'scrap', at: 24 }, { kind: 'ask', at: 3, place: 1, price: 9.5 }, { kind: 'ask', at: 3, place: 1, price: 80 }, { kind: 'take', at: 0, place: 2 }]

    expect(writeMoves(moves)).toBe('v p12.3 s24 a3.1.9.5 a3.1.80 t0.2')
    expect(readMoves(writeMoves(moves))).toEqual(moves)
    expect(readMoves('')).toEqual([])
  })

  it.each(['win', 'v  v', 's25', 't0.3', 'p1', 'a1.1.-4', 7, null, 'v '.repeat(2001).trim()])('won’t read %j as a Sunday', (written) => {
    expect(readMoves(written)).toBeNull()
  })

  it('puts the best takings first', () => {
    const result = (name: string, takings: number, walked: number) => ({ name, takings, walked, sold: 5, best: null, tookEveryFirstOffer: false })

    const order = [result('Dad', 88, 0), result('Marcus', 164, 2), result('Leah', 164, 1)].sort(compareFairs)

    expect(order.map(({ name }) => name)).toEqual(['Leah', 'Marcus', 'Dad'])
  })
})

describe('which Sunday it is', () => {
  it('finds the one before and the one after', () => {
    expect(weekday(SUNDAY)).toBe(6)
    expect(lastSunday(SUNDAY)).toBe(SUNDAY)
    expect(lastSunday('2026-12-30')).toBe(SUNDAY)
    expect(nextSunday(SUNDAY)).toBe('2027-01-03')
    expect(isSunday('2026-12-28')).toBe(false)
  })

  it('takes a Sunday while it’s Sunday anywhere', () => {
    expect(isOnSomewhere(SUNDAY, '2026-12-26')).toBe(true)
    expect(isOnSomewhere(SUNDAY, '2026-12-28')).toBe(true)
    expect(isOnSomewhere(SUNDAY, '2026-12-29')).toBe(false)
    expect(isOnSomewhere('2026-12-28', '2026-12-28')).toBe(false)
  })
})

describe('one go each Sunday', () => {
  it('gives the first Sunday away, and the rest come with the purchase', () => {
    const first = fairOpened(newSave(), SUNDAY)
    const second = fairOpened(first, nextSunday(SUNDAY))

    expect(first.freeFair).toBe(SUNDAY)
    expect(second).toBe(first)
    expect(Object.keys(fairOpened(unlock(first), nextSunday(SUNDAY)).fairs)).toHaveLength(2)
  })

  it('writes down every move, so it can be carried on and sent', () => {
    const opened = fairOpened(newSave(), SUNDAY)

    const { save, day } = fairTapped(opened, SUNDAY, startFair(SUNDAY), { kind: 'van' })

    expect(save.fairs[SUNDAY]!.moves).toEqual([{ kind: 'van' }])
    expect(playFair(SUNDAY, save.fairs[SUNDAY]!.moves)).toEqual(day)
  })

  it('can still be read back after somebody swaps two things all afternoon', () => {
    let save = fairOpened(newSave(), SUNDAY)
    let day = startFair(SUNDAY)
    const tap = (move: Move) => {
      const after = fairTapped(save, SUNDAY, day, move)
      save = after.save
      day = after.day
      return after.happened.kind
    }
    vanTaps(1).forEach(tap)
    for (let i = 0; i < 2500; i++)
      tap({ kind: 'put', from: i % 2 === 0 ? 0 : 1, to: i % 2 === 0 ? 1 : 0 })
    expect(decodeSave(JSON.parse(JSON.stringify(save))).ok).toBe(true)
    // Everything else still works.
    expect(tap({ kind: 'van' })).toBe('out')
  })

  it('is over once you’ve packed up', () => {
    const packed = fairPackedUp(fairOpened(newSave(), SUNDAY), SUNDAY)

    expect(fairTapped(packed, SUNDAY, startFair(SUNDAY), { kind: 'van' }).save).toBe(packed)
    expect(fairOpened(packed, SUNDAY)).toBe(packed)
  })

  it('forgets the oldest once there are enough', () => {
    let save = unlock(newSave())
    for (let week = 0; week < 9; week++)
      save = fairOpened(save, addDays(SUNDAY, week * 7))

    expect(Object.keys(save.fairs)).toHaveLength(6)
    expect(save.fairs[SUNDAY]).toBeUndefined()
  })
})
