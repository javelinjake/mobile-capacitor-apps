import { describe, expect, it } from 'vitest'
import { bookedIn, finishWeekend, goTo, hireField, hiring, learn, newCareer, packSave, readSave } from '../src'

/** A weekend that has got to Sunday night with these stars and this much in the tin. */
function sundayNight(stars: number, money: number, field: 0 | 1 | 2 = 0) {
  const { career, weekend } = goTo({ ...newCareer(7), fields: [0, 1, 2] }, field)!
  weekend.day = 2
  weekend.phase = 'night'
  weekend.money = money
  weekend.results = [{ stars } as never]
  return finishWeekend({ ...career, fields: [0] }, weekend)
}

describe('fields', () => {
  it('start with Bottom Field and no way on to the others', () => {
    const career = newCareer(1)
    expect(hiring(career, 0)).toBe('yours')
    expect(hiring(career, 1)).toBe('stars')
    expect(goTo(career, 1)).toBeNull()
  })

  it('are hired with one weekend’s stars and money, once, and kept', () => {
    const career = sundayNight(4, 9400)
    expect(hiring(career, 1)).toBe('yes')
    const after = hireField(career, 1)!
    expect(after.fields).toEqual([0, 1])
    expect(after.last!.money).toBe(400)
    expect(hireField(after, 1)).toBeNull()
    expect(goTo(after, 1)!.weekend.field).toBe(1)
  })

  it('say whether it was the stars or the money that fell short', () => {
    expect(hiring(sundayNight(3, 20_000), 1)).toBe('stars')
    expect(hiring(sundayNight(9, 8999), 1)).toBe('money')
  })
})

describe('a career', () => {
  it('keeps the best a field has ever had, not the last', () => {
    const good = sundayNight(7, 1000)
    const { weekend } = goTo(good, 0)!
    Object.assign(weekend, { day: 2, phase: 'night', results: [{ stars: 2 }] })
    const after = finishWeekend(good, weekend)
    expect(after.best).toEqual([7, -1, -1])
    expect(after.last!.stars).toBe(2)
  })

  it('never gives the same weekend twice, and always the same ones for the same seed', () => {
    const first = goTo(newCareer(5), 0)!
    const second = goTo(first.career, 0)!
    expect(second.weekend.seed).not.toBe(first.weekend.seed)
    expect(goTo(newCareer(5), 0)!.weekend.offers).toEqual(first.weekend.offers)
  })

  it('remembers every band once', () => {
    expect(bookedIn(bookedIn(newCareer(1), [3, 9, 1]), [9, 4, 1]).bands).toEqual([1, 3, 4, 9])
  })
})

describe('the save', () => {
  it('comes back as it went', () => {
    const { career, weekend } = goTo(learn(newCareer(3), 'pull'), 0)!
    weekend.tractor.angle = 0.25
    // Saved to a ten-thousandth of a square.
    weekend.mud = weekend.mud.map(mud => Math.round(mud * 1e4) / 1e4)
    const read = readSave(JSON.parse(JSON.stringify(packSave({ career, weekend }))))
    expect(read).toEqual({ ok: true, save: { career, weekend } })
  })

  it('keeps what was won when the weekend in it cannot be read', () => {
    const career = sundayNight(5, 100)
    const read = readSave({ version: 1, career, weekend: '{broken' })
    expect(read).toEqual({ ok: true, save: { career, weekend: null } })
  })

  it('leaves a newer game’s save alone and refuses nonsense', () => {
    expect(readSave({ version: 9, career: {}, weekend: null })).toEqual({ ok: false, reason: 'future' })
    expect(readSave({ version: 1, career: { seed: 1 }, weekend: null })).toEqual({ ok: false, reason: 'invalid' })
    expect(readSave(null)).toEqual({ ok: false, reason: 'invalid' })
  })
})
