import type { Save } from '../src'
import { describe, expect, it } from 'vitest'
import { canDoNextJob, decodeSave, faced, jobPaidFor, JOBS, lookAt, morningCame, needsUnlock, newSave, packedUp, stallOpened, tapped, unlock } from '../src'
import { seal, unseal } from '../src/day/sealed'
import { board, customer, day, jugOnTheStall } from './helpers'

function readBack(save: Save): Save {
  const decoded = decodeSave(JSON.parse(JSON.stringify(save)))
  if (!decoded.ok)
    throw new Error(decoded.detail)
  return decoded.value
}

/** Facing somebody who wants the milk jug, and would go to £10 for it. */
function haggling(given: Partial<Save> = {}): Save {
  const today = seal(day({ here: [customer({ top: 10, offer: 6 }), null, null], board: [...jugOnTheStall(), ...board(...Array.from({ length: 19 }, () => null))] }))
  return faced({ ...newSave(), game: 1, today, ...given }, { at: 0, place: 0 })
}

describe('closing the game and coming back', () => {
  it('changes nothing in the middle of a haggle', () => {
    // 1. Set up: a haggle where one price has been turned down
    const { save } = tapped(haggling(), { kind: 'ask', at: 0, place: 0, price: 12 })

    // 2. Close it, open it, and ask again
    const cameBack = readBack(save)
    const stayed = tapped(save, { kind: 'ask', at: 0, place: 0, price: 10 })
    const returned = tapped(cameBack, { kind: 'ask', at: 0, place: 0, price: 10 })

    // 3. Nothing was forgotten, and the same price gets the same answer
    expect(cameBack).toEqual(save)
    expect(lookAt(cameBack.today!).here[0]).toMatchObject({ offer: 8, cameUp: 2 })
    expect(returned).toEqual(stayed)
  })

  it('keeps everything from a whole day, and the night after it', () => {
    let save = stallOpened(newSave(), 42)
    for (let turn = 0; turn < 12; turn++)
      save = readBack(tapped(save, { kind: 'van' }).save)

    const night = packedUp(save)

    expect(readBack(night)).toEqual(night)
    expect(readBack(morningCame(night)).day).toBe(2)
  })

  it('leaves a save from a newer build alone, and spots one that’s broken', () => {
    expect(decodeSave({ ...newSave(), version: 2 })).toMatchObject({ ok: false, reason: 'future' })
    expect(decodeSave({ ...newSave(), pot: -4 })).toMatchObject({ ok: false, reason: 'invalid' })
    expect(decodeSave('nonsense')).toMatchObject({ ok: false, reason: 'invalid' })
  })
})

describe('what the phone remembers', () => {
  it('writes down who paid the most for a thing', () => {
    const { save } = tapped(haggling(), { kind: 'ask', at: 0, place: 0, price: 9.5 })

    expect(save.best).toEqual({ 'tea-2': { price: 9.5, who: 'osei' } })
    expect(save.soldTo).toEqual({ osei: 1 })
    expect(save.mostPaid).toEqual({ osei: 9.5 })
    expect(save.facing).toBeNull()
  })

  it('keeps the old best when the next one pays less', () => {
    const before = haggling({ best: { 'tea-2': { price: 40, who: 'pat' } }, mostPaid: { osei: 30 } })

    const { save } = tapped(before, { kind: 'take', at: 0, place: 0 })

    expect(save.best['tea-2']).toEqual({ price: 40, who: 'pat' })
    expect(save.mostPaid.osei).toBe(30)
    expect(save.soldOf['tea-2']).toBe(1)
  })

  it('finds a thing the first time it’s on the stall, and only once', () => {
    let save = stallOpened(newSave(), 42)
    for (let turn = 0; turn < 20; turn++)
      save = tapped(save, { kind: 'van' }).save

    expect(save.found.length).toBeGreaterThan(3)
    expect(new Set(save.found).size).toBe(save.found.length)
  })

  it('doesn’t change at all when a tap does nothing', () => {
    const save = haggling()

    expect(tapped(save, { kind: 'put', from: 4, to: 5 }).save).toBe(save)
  })
})

describe('mending the hall', () => {
  const rich = (given: Partial<Save> = {}): Save => ({ ...newSave(), pot: 9000, ...given })

  it('puts the takings by when you pack up', () => {
    const { save } = tapped(haggling({ pot: 12 }), { kind: 'take', at: 0, place: 0 })

    const night = packedUp(save)

    expect(night.pot).toBe(18)
    expect(night.today).toBeNull()
    expect(night.night).toMatchObject({ day: 1, sales: 1, walked: 0, takings: 6, best: { who: 'osei', thing: 'tea-2', price: 6 } })
  })

  it('does the jobs in order, and takes what each one costs', () => {
    const after = jobPaidFor({ ...newSave(), pot: 70 })

    expect(after).toMatchObject({ jobsDone: 1, pot: 50 })
    expect(jobPaidFor(after)).toMatchObject({ jobsDone: 2, pot: 5 })
  })

  it('won’t do a job you can’t afford', () => {
    const poor = { ...newSave(), pot: 19.5 }

    expect(canDoNextJob(poor)).toBe(false)
    expect(jobPaidFor(poor)).toBe(poor)
  })

  it('stops after the fourth until the rest is bought', () => {
    const fourDone = rich({ jobsDone: 4 })

    expect(needsUnlock(fourDone)).toBe(true)
    expect(jobPaidFor(fourDone)).toBe(fourDone)
    expect(jobPaidFor(unlock(fourDone)).jobsDone).toBe(5)
  })

  it('opens the doors with the twelfth, on the day it was', () => {
    const after = jobPaidFor(rich({ jobsDone: JOBS.length - 1, unlocked: true, day: 38 }))

    expect(after).toMatchObject({ jobsDone: 12, openedOn: 38 })
    expect(needsUnlock(after)).toBe(false)
    expect(jobPaidFor(after)).toBe(after)
  })

  it('keeps going after the ending, with more space on the stall', () => {
    const { today } = stallOpened(rich({ jobsDone: 12, unlocked: true, day: 39, openedOn: 38 }), 1)

    expect(unseal(today!).board).toHaveLength(25)
    expect(unseal(today!).people).toHaveLength(11)
  })
})
