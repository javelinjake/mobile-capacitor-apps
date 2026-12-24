import type { Go, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { arrivesWith, canTakeBack, decodeSave, dogOf, fieldDone, FIELDS, flockBy, hasDog, isOpen, neighbourFetches, neighbourTerms, newSave, nextField, setOff, shouldOfferNoAds, starsFor, startAgain, straysOut, takeBack } from '../src'

const TODAY = '2026-12-24'

function go(count: number, lost = 0, seconds = 20): Go {
  return { count, home: count - lost, seconds, given: 60 }
}

/** A save that has passed fields up to `id`, each with every sheep home and three stars, with no lambs. */
function upTo(id: number, flock = flockBy(id)): Save {
  const fields = Object.fromEntries(FIELDS.filter(field => field.id <= id).map(field => [field.id, { stars: 3 as const, best: 20, arrived: flockBy(field.id) }]))
  return { ...newSave(), fields, flock }
}

describe('stars', () => {
  it.each([
    ['one short of nine in ten', { count: 100, home: 89, seconds: 10, given: 60 }, 0],
    ['nine in ten exactly', { count: 10, home: 9, seconds: 10, given: 60 }, 1],
    ['all but one, quickly', { count: 100, home: 99, seconds: 1, given: 60 }, 1],
    ['all home, just past half time', { count: 10, home: 10, seconds: 30.1, given: 60 }, 2],
    ['all home in half the time', { count: 10, home: 10, seconds: 30, given: 60 }, 3],
    ['all home with no dusk to beat', { count: 10, home: 10, seconds: 5, given: 60, noDusk: true }, 2],
  ] as const)('%s', (_, result, stars) => expect(starsFor(result)).toBe(stars))
})

describe('the flock you own', () => {
  it('starts at ten, and grows by each new field', () => {
    let save = newSave()
    expect(arrivesWith(save, 1)).toBe(10)
    save = fieldDone(save, 1, go(10)).save
    expect(save.flock).toBe(10)
    expect(nextField(save)?.id).toBe(2)
    expect(arrivesWith(save, 2)).toBe(18)
  })

  it('takes three off for losing three, once', () => {
    const save = upTo(11)
    const count = arrivesWith(save, 12)
    const { save: after, result } = fieldDone(save, 12, go(count, 3))
    expect(result).toMatchObject({ lost: 3, stars: 1, isNew: true, flock: count - 3 })
    expect(after.flock).toBe(count - 3)
    // Playing it again, and losing more, costs nothing.
    const again = fieldDone(after, 12, go(arrivesWith(after, 12), 9))
    expect(again.save.flock).toBe(count - 3)
    expect(again.save.fields[12].stars).toBe(1)
  })

  it('gives another try with the same flock when fewer than nine in ten come home', () => {
    const save = upTo(11)
    const count = arrivesWith(save, 12)
    const { save: after, result } = fieldDone(save, 12, go(count, 40))
    expect(result.stars).toBe(0)
    expect(after).toBe(save)
    expect(arrivesWith(after, 12)).toBe(count)
  })

  it('brings a lamb for every forty with the first three stars, and only then', () => {
    const save = upTo(12, 160)
    const count = arrivesWith(save, 13)
    expect(count).toBe(170)
    const { save: after, result } = fieldDone(save, 13, go(count))
    expect(result.lambs).toBe(4)
    expect(after.flock).toBe(174)
    expect(fieldDone(after, 13, go(170)).result.lambs).toBe(0)
  })

  it('lets a flock that lost a lot grow back from old fields, so the Fell can still be reached', () => {
    let save: Save = { ...upTo(20), flock: 150 }
    expect(isOpen(save, 21)).toBe(false)
    let goes = 0
    while (!isOpen(save, 21) && goes < 30) {
      save = fieldDone(save, 20, go(arrivesWith(save, 20))).save
      goes++
    }
    expect(goes).toBeLessThanOrEqual(10)
    // And it stays open, whatever happens next.
    expect(isOpen({ ...save, flock: 150 }, 21)).toBe(true)
  })

  it('never goes past three hundred', () => {
    const save = { ...upTo(29), flock: 298 }
    expect(arrivesWith(save, 30)).toBe(300)
    expect(fieldDone(save, 30, go(300)).save.flock).toBe(300)
  })

  it('goes back to what it was when "Again" is chosen after leaving some out', () => {
    const save = upTo(11)
    const count = arrivesWith(save, 12)
    const lost = fieldDone(save, 12, go(count, 3)).save
    expect(canTakeBack(lost, 12)).toBe(true)
    const back = takeBack(lost, 12)
    expect(back).toEqual(save)
    expect(arrivesWith(back, 12)).toBe(count)
    // Too late once they have moved on.
    expect(canTakeBack(setOff(lost, 13), 12)).toBe(false)
  })

  it('starts again with ten, and keeps what was bought and chosen', () => {
    const save: Save = { ...upTo(12), owned: ['mop'], dog: 'mop', trialsWon: ['2027-01-04', '2027-01-11'] }
    expect(startAgain(save)).toEqual({ ...newSave(), owned: ['mop'], dog: 'mop', trialsWon: ['2027-01-04', '2027-01-11'] })
  })
})

describe('the neighbour', () => {
  const save = upTo(11)
  const count = arrivesWith(save, 12)
  const lost = fieldDone(save, 12, go(count, 3)).save

  it('brings back exactly what was lost, and only once', () => {
    const after = neighbourFetches(lost, TODAY)
    expect(after.flock).toBe(count)
    expect(straysOut(after)).toBe(0)
    expect(neighbourFetches(after, TODAY)).toBe(after)
  })

  it('goes for nothing once a day, then for an ad, and always with No ads', () => {
    expect(neighbourTerms(lost, TODAY)).toBe('today')
    const after = neighbourFetches(lost, TODAY)
    expect(neighbourTerms(after, TODAY)).toBe('ad')
    expect(neighbourTerms(after, '2026-12-25')).toBe('today')
    expect(neighbourTerms({ ...after, owned: ['no_ads'] }, TODAY)).toBe('always')
  })

  it('will not go for strays from an old field', () => {
    const moved = setOff(lost, 13)
    expect(straysOut(moved)).toBe(0)
    expect(neighbourFetches(moved, TODAY).flock).toBe(count - 3)
  })

  it('offers No ads after the third time, once, and not to somebody who has it', () => {
    const third = { ...lost, neighbour: { uses: 3, offered: false } }
    expect(shouldOfferNoAds({ ...lost, neighbour: { uses: 2, offered: false } })).toBe(false)
    expect(shouldOfferNoAds(third)).toBe(true)
    expect(shouldOfferNoAds({ ...third, neighbour: { uses: 4, offered: true } })).toBe(false)
    expect(shouldOfferNoAds({ ...third, owned: ['no_ads'] })).toBe(false)
  })
})

describe('the dogs', () => {
  it('come from fields, the shop and trials', () => {
    const save = newSave()
    expect(hasDog(save, 'bess')).toBe(true)
    expect(hasDog(save, 'rusty')).toBe(false)
    expect(hasDog(upTo(5), 'rusty')).toBe(true)
    expect(hasDog({ ...save, owned: ['no_ads'] }, 'mist')).toBe(true)
    expect(hasDog({ ...save, owned: ['no_ads'] }, 'mop')).toBe(false)
    expect(hasDog({ ...save, trialsWon: ['a', 'b', 'c'] }, 'midnight')).toBe(false)
    expect(hasDog({ ...save, trialsWon: ['a', 'b', 'c', 'd'] }, 'midnight')).toBe(true)
  })

  it('falls back to Bess when a dog was refunded', () => {
    expect(dogOf({ ...newSave(), dog: 'mop' })).toBe('bess')
  })
})

describe('reading a save', () => {
  it('gives back what was written', () => {
    const save = fieldDone(upTo(11), 12, go(127, 2)).save
    expect(decodeSave(JSON.parse(JSON.stringify(save)))).toEqual({ ok: true, save })
  })

  it('refuses one that is damaged, and leaves a newer one alone', () => {
    expect(decodeSave({ ...newSave(), flock: -1 })).toMatchObject({ ok: false, reason: 'invalid' })
    expect(decodeSave({ ...newSave(), flock: 9000 })).toMatchObject({ ok: false, reason: 'invalid' })
    expect(decodeSave({ version: 2 })).toMatchObject({ ok: false, reason: 'future' })
    expect(decodeSave(null)).toMatchObject({ ok: false, reason: 'invalid' })
  })
})
