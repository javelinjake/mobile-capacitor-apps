import type { Playing, Save, Wedding } from '../src'
import { describe, expect, it } from 'vitest'
import { readWeddings } from '../scripts/files'
import { countAd, decodeSave, finishWedding, introToPlay, isHintFree, isOpen, keepTable, mayShowAd, moveGuest, newPieces, newSave, pickUpWhereLeft, shouldOfferPurchase, shouldOfferReminder, showHint, startPlaying, weddingFor, weekEnding } from '../src'
import { FIRST } from '../src/maker'
import { seated, TODAY } from './test-helpers'

const today = TODAY.id
const done: Playing = { ...startPlaying(TODAY), seating: seated(TODAY.answer), seconds: 252.4, keithMoves: 6, hintsShown: [0] }

function saveAfter(weddings: number): Save {
  let save = newSave()
  for (let count = 0; count < weddings; count++)
    save = finishWedding(save, { ...TODAY, id: `hall-${count}` }, done, today)
  return save
}

describe('finishing a wedding', () => {
  // Everything the Solved page shows, and the album, come from this one step.
  it('keeps the result, moves the streak and meets the family', () => {
    const save = finishWedding(keepTable(newSave(), today, done), TODAY, done, today)
    expect(save.solved[today]).toMatchObject({ seconds: 252, keithMoves: 6, hints: 1 })
    expect(save.solved[today].line).toEqual({ by: 'nan', says: 'I’ll sit between them. I’ve done it since 2009.' })
    expect(save.streak).toBe(1)
    expect(save.met).toHaveLength(8)
    expect(save.tables).toEqual({})
  })

  // Playing one again must not find another story piece or change the time.
  it('changes nothing the second time', () => {
    const once = finishWedding(newSave(), TODAY, done, today)
    expect(finishWedding(once, TODAY, { ...done, seconds: 1 }, today)).toEqual(once)
  })

  // A piece turns up after a wedding with both people in it: the first after one, the second after two.
  it('turns up a story piece for each feud at the table', () => {
    const before = newSave()
    const after = finishWedding(before, TODAY, done, today)
    expect(newPieces(before, after).map(piece => piece.title)).toEqual(['The marrow', 'The board game', 'The hat'])
    const third = saveAfter(3)
    const fourth = finishWedding(third, { ...TODAY, id: 'hall-9' }, done, today)
    expect(newPieces(saveAfter(2), third)).toEqual([])
    expect(newPieces(third, fourth).map(piece => piece.title)).toContain('The toast')
  })
})

describe('what is open', () => {
  const save = newSave()
  const paid = { ...save, noAds: true }

  // Today is always free. Tomorrow is never open, even when paid for.
  it('opens today to everyone and tomorrow to nobody', () => {
    expect(isOpen(save, '2026-12-24', today)).toBe(true)
    expect(isOpen(paid, '2026-12-25', today)).toBe(false)
  })

  // Missed days and the rest of the archive are what the purchase opens.
  it('opens missed days and the whole archive with the purchase', () => {
    expect(isOpen(save, '2026-12-23', today)).toBe(false)
    expect(isOpen(paid, '2026-12-23', today)).toBe(true)
    expect(isOpen(save, 'hall-03', today)).toBe(true)
    expect(isOpen(save, 'hall-04', today)).toBe(false)
    expect(isOpen(paid, 'hall-04', today)).toBe(true)
    expect(isOpen(paid, 'nonsense', today)).toBe(false)
  })
})

describe('the introduction', () => {
  // Two small weddings, in order, unless they are skipped.
  it('plays the first, then the second, then stops', () => {
    const save = newSave()
    expect(introToPlay(save)).toBe('first')
    const afterFirst = finishWedding(save, FIRST, startPlaying(FIRST), today)
    expect(introToPlay(afterFirst)).toBe('second')
    expect(introToPlay({ ...afterFirst, skippedIntro: true })).toBeUndefined()
  })
})

describe('hints, ads and offers', () => {
  // One free hint each wedding, reading it again is free, and the purchase makes them all free.
  it('gives one hint away', () => {
    const playing = startPlaying(TODAY)
    expect(isHintFree(newSave(), playing, 0)).toBe(true)
    const after = showHint(playing, 0)
    expect(isHintFree(newSave(), after, 0)).toBe(true)
    expect(isHintFree(newSave(), after, 1)).toBe(false)
    expect(isHintFree({ ...newSave(), noAds: true }, after, 1)).toBe(true)
  })

  // Twice a day at most, starting again the next day, and never after paying.
  it('shows an ad twice a day at most', () => {
    const twice = countAd(countAd(newSave(), today), today)
    expect(mayShowAd(newSave(), today)).toBe(true)
    expect(mayShowAd(twice, today)).toBe(false)
    expect(mayShowAd(twice, '2026-12-25')).toBe(true)
    expect(mayShowAd({ ...newSave(), noAds: true }, today)).toBe(false)
  })

  // The reminder after the third wedding, the purchase after the seventh, each asked once.
  it('asks at the right time, once', () => {
    expect(shouldOfferReminder(saveAfter(2))).toBe(false)
    expect(shouldOfferReminder(saveAfter(3))).toBe(true)
    expect(shouldOfferReminder({ ...saveAfter(3), reminderOffered: true })).toBe(false)
    expect(shouldOfferPurchase(saveAfter(6))).toBe(false)
    expect(shouldOfferPurchase(saveAfter(7))).toBe(true)
    expect(shouldOfferPurchase({ ...saveAfter(7), offered: true })).toBe(false)
  })
})

describe('the save', () => {
  // What goes in comes back out, including a table left half way through.
  it('reads back what it wrote', () => {
    const half = moveGuest(TODAY, startPlaying(TODAY), 'keith', 3)
    const save = keepTable(saveAfter(4), today, { ...half, pencil: { 5: ['jean'] } })
    const decoded = decodeSave(JSON.parse(JSON.stringify(save)))
    expect(decoded).toEqual({ ok: true, save })
    expect(pickUpWhereLeft(save, TODAY)).toEqual({ ...half, pencil: { 5: ['jean'] }, before: [] })
  })

  // A save from a newer version must be left alone, not replaced with an empty one.
  it('tells a newer save from a broken one', () => {
    expect(decodeSave({ ...newSave(), version: 2 })).toMatchObject({ ok: false, reason: 'future' })
    expect(decodeSave({ ...newSave(), met: ['nobody'] })).toMatchObject({ ok: false, reason: 'invalid' })
    expect(decodeSave(null)).toMatchObject({ ok: false, reason: 'invalid' })
  })

  // If an update changes a wedding, an old half-finished table for it must not seat people who are not coming.
  it('starts again when the saved table is for different people', () => {
    const save = keepTable(newSave(), today, { ...startPlaying(TODAY), seating: { ray: 4 } })
    expect(pickUpWhereLeft(save, TODAY)).toEqual(startPlaying(TODAY))
  })
})

describe('finding today’s wedding', () => {
  const dailies = readWeddings('daily-2026.json')
  const archive = readWeddings('archive.json')

  it('looks it up by date', () => {
    expect(weddingFor(today, dailies, archive)).toEqual(TODAY)
  })

  // Past the end of the file there is still a wedding, the same one all day, under that day's date.
  it('falls back to the archive when the file runs out', () => {
    const wedding: Wedding = weddingFor('2031-06-01', dailies, archive)
    expect(wedding.id).toBe('2031-06-01')
    expect(wedding.answer).toHaveLength(wedding.seats)
    expect(weddingFor('2031-06-01', dailies, archive)).toEqual(wedding)
  })

  it('lists the week that ends today', () => {
    expect(weekEnding('2027-01-03')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
  })
})
