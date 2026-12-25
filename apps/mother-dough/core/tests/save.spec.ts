import type { Save } from '../src'
import { describe, expect, it } from 'vitest'
import { bakeWithHim, bringHome, buyJars, DAY, decodeSave, dressHim, emptyJar, feedHim, giveHalfAway, hideName, HOUR, kitchenOf, moveHim, nameHim, newSave, NO_BAKES, readRecord, recordOf, setFridge, slowHim, timesOf } from '../src'
import { gerald, monday, MONDAY } from './helpers'
import oldSave from './saves/version-1.json'

const home: Save = { ...newSave(), starter: gerald(), roots: { founder: 'moira', generation: 5 }, feeds: 1, lastFedAt: monday }
const doublesAt = timesOf(home.starter!, kitchenOf(home.starter!)).doublesAt

describe('the save', () => {
  it('opens one from the first version', () => {
    const read = decodeSave(oldSave)
    expect(read.ok && read.value.starter?.name).toBe('Gerald')
    expect(read.ok && read.value.ownsJars).toBe(true)
  })

  it('survives being written and read', () => {
    for (const save of [newSave(), home, setFridge(home, true, monday), moveHim(home, 'leeds')])
      expect(decodeSave(JSON.parse(JSON.stringify(save)))).toEqual({ ok: true, value: save })
  })

  it('never writes over one from a newer version, and says what is wrong with a broken one', () => {
    expect(decodeSave({ version: 2 })).toMatchObject({ ok: false, reason: 'future' })
    expect(decodeSave({ ...home, starter: { ...home.starter, fedAt: 'Monday' } })).toMatchObject({ ok: false, reason: 'invalid', detail: expect.stringContaining('fedAt') })
    expect(decodeSave(null)).toMatchObject({ ok: false, reason: 'invalid' })
  })

  it('counts a feed only when he took it', () => {
    expect(feedHim(home, { flour: 3, water: 4 }, monday + 60_000, MONDAY)).toBe(home)
    expect(feedHim(home, { flour: 3, water: 4 }, monday + DAY, '2026-09-08')).toMatchObject({ feeds: 2, lastFedAt: monday + DAY })
  })

  it('counts a bake, and not one he isn’t up to', () => {
    expect(bakeWithHim(home, 'loaf', doublesAt).bakes).toEqual({ ...NO_BAKES, loaf: 1 })
    expect(bakeWithHim(home, 'pizza', doublesAt)).toBe(home)
    const baked = bakeWithHim(home, 'loaf', doublesAt)
    expect(bakeWithHim(baked, 'loaf', doublesAt)).toBe(baked)
  })

  it('dresses him only in what is owned', () => {
    expect(dressHim(home, 'teapot')).toBe(home)
    expect(dressHim(buyJars(home), 'teapot').look).toBe('teapot')
    expect(dressHim(home, 'red').look).toBe('red')
  })

  it('remembers when he was really fed, whatever slowing him down does', () => {
    const slow = slowHim(home, true, monday + 5 * HOUR)
    expect(slow.starter!.fedAt).toBe(monday - 5 * HOUR)
    expect(recordOf(slow)!.lastFedAt).toBe(monday)
  })

  it('gives back the same save when there is nothing to change', () => {
    expect(nameHim(home, 'Gerald')).toBe(home)
    expect(giveHalfAway(newSave())).toEqual(newSave())
    expect(hideName(hideName(home, '3'), '3').reported).toEqual(['3'])
    expect(setFridge(home, false, monday)).toBe(home)
    expect(moveHim(moveHim(home, 'leeds'), null).starter).not.toHaveProperty('town')
  })
})

describe('what the server keeps', () => {
  it('is enough to have him back on a new phone', () => {
    const played = moveHim(giveHalfAway(bakeWithHim(buyJars(home), 'loaf', doublesAt)), 'hull')
    const record = readRecord(JSON.parse(JSON.stringify(recordOf(played))))!
    const { id, name, parent, born } = home.starter!
    const back = bringHome(newSave(), { id, name, parent, born, founder: 'moira', generation: 5, isNameHidden: false, record })
    expect(back).toEqual({ ...played, ownsJars: false })
  })

  it('is refused if it isn’t a jar', () => {
    const record = recordOf(home)!
    expect(readRecord(record)).toEqual(record)
    expect(readRecord({ ...record, look: 'crown' })).toBeNull()
    expect(readRecord({ ...record, town: '12 Acacia Avenue' })).toBeNull()
    expect(readRecord({ ...record, jar: { ...record.jar, water: 8 } })).toBeNull()
    expect(readRecord({ ...record, jar: { ...record.jar, fedOn: 'Monday' } })).toBeNull()
    expect(readRecord({ ...record, email: 'x' })).not.toHaveProperty('email')
  })

  it('leaves what was paid for when he is deleted', () => {
    const empty = emptyJar(buyJars(home))
    expect(empty.starter).toBeNull()
    expect(empty.ownsJars).toBe(true)
    expect(recordOf(empty)).toBeNull()
  })
})
