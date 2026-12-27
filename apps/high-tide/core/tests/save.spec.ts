import type { Beach, Ending, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { adShown, beachAfter, BEACHES, canSkip, currentBeach, decodeSave, diggingOn, GROUPS, isAdDue, isBeachOpen, isGroupOpen, keepDigging, lastDiggingOn, makeScoop, newSave, nextGroup, openEverything, recordOf, skipBeach, tideFinished } from '../src'

const won = (left: number, scoops: number): Ending => ({ left, scoops, wave: 4, waves: 4, notes: [] })
const LOST: Ending = { left: 0, scoops: 3, wave: 3, waves: 4, lost: { way: 'over', side: 'front' }, notes: [] }

/** Beats beaches one after another. `scoops` over the best gives two stars instead of three. */
function beat(save: Save, beaches: readonly Beach[], over = 0): Save {
  return beaches.reduce((sofar, beach) => tideFinished(sofar, beach, [], won(80, beach.best + over)), save)
}

describe('a new player', () => {
  it('has the first beach open and nothing else', () => {
    expect(BEACHES.filter(beach => isBeachOpen(newSave(), beach)).map(({ id }) => id)).toEqual(['first-paddle'])
    expect(currentBeach(newSave()).id).toBe('first-paddle')
  })

  it('opens the next beach by keeping any of the castle', () => {
    const save = tideFinished(newSave(), BEACHES[0]!, [], won(3, 9))

    expect(beachAfter(save, BEACHES[0]!)?.id).toBe('wide-berth')
    expect(currentBeach(save).id).toBe('wide-berth')
  })
})

describe('groups', () => {
  it('open with stars from anywhere', () => {
    const [paddling, channels] = GROUPS
    const fourteen = beat(beat(newSave(), paddling!.beaches.slice(0, 4)), paddling!.beaches.slice(4, 5), 1)

    expect(isGroupOpen(fourteen, channels!)).toBe(false)
    expect(nextGroup(fourteen)).toEqual({ group: channels, wants: 1 })
    expect(isGroupOpen(beat(fourteen, paddling!.beaches.slice(4, 5)), channels!)).toBe(true)
  })

  it('stay shut without the purchase when they have to be bought', () => {
    const night = GROUPS.find(({ id }) => id === 'night-tides')!
    const save = beat(newSave(), BEACHES.slice(0, 40))

    expect(isGroupOpen(save, night)).toBe(false)
    expect(isBeachOpen({ ...save, unlocked: true }, night.beaches[0]!)).toBe(true)
    expect(isBeachOpen({ ...save, unlocked: true }, night.beaches[1]!)).toBe(false)
  })
})

describe('a beach somebody is stuck on', () => {
  const beach = BEACHES[0]!
  const lost = (times: number) => Array.from({ length: times }).reduce<Save>(save => tideFinished(save, beach, [], LOST), newSave())

  it('can be skipped after five tries, and not before', () => {
    expect(canSkip(lost(4), beach)).toBe(false)
    expect(canSkip(lost(5), beach)).toBe(true)
  })

  it('opens the next one, and is still there to come back to', () => {
    const save = skipBeach(lost(5), beach)

    expect(currentBeach(save).id).toBe('wide-berth')
    expect(isBeachOpen(save, beach)).toBe(true)
    expect(recordOf(save, beach.id).stars).toBe(0)
  })
})

describe('the best go', () => {
  const beach = BEACHES[1]!

  it('is the one with fewer scoops, then the drier castle', () => {
    const goes = [won(60, 5), won(70, 5), won(55, 4), won(90, 6)]
    const save = goes.reduce((sofar, go) => tideFinished(sofar, beach, [], go), newSave())

    expect(recordOf(save, beach.id).best).toEqual({ scoops: 4, left: 55 })
  })

  it('never loses stars to a worse go afterwards', () => {
    const save = tideFinished(tideFinished(newSave(), beach, [], won(80, beach.best)), beach, [], won(10, 1))

    expect(recordOf(save, beach.id)).toMatchObject({ stars: 3, best: { scoops: beach.best, left: 80 }, tides: 2 })
  })
})

describe('adverts', () => {
  it('never come in the first ten beaches, and then after every fourth beach beaten', () => {
    const due = BEACHES.slice(0, 20).reduce<{ save: Save, after: number[] }>(({ save, after }, beach, index) => {
      const next = tideFinished(save, beach, [], won(80, beach.best))
      return isAdDue(next) ? { save: adShown(next), after: [...after, index + 1] } : { save: next, after }
    }, { save: newSave(), after: [] })

    expect(due.after).toEqual([14, 18])
  })

  it('do not count beating the same beach again, or losing', () => {
    const beach = BEACHES[12]!
    const save = [won(80, 3), won(80, 3), won(80, 3), won(80, 3), LOST].reduce((sofar, go) => tideFinished(sofar, beach, [], go), newSave())

    expect(save.beatenSinceAd).toBe(1)
  })

  it('never come once they have paid', () => {
    expect(isAdDue({ ...newSave(), unlocked: true, beatenSinceAd: 9 })).toBe(false)
  })
})

it('opens all eighty beaches for a playtest', () => {
  expect(BEACHES.filter(beach => !isBeachOpen(openEverything(newSave()), beach))).toEqual([])
})

describe('the save', () => {
  const digging = [makeScoop({ x: 100, y: 300 }, { x: 150, y: 310 }, false), makeScoop({ x: 200, y: 400 }, { x: 200, y: 400 }, true)]

  it('keeps the digging on each beach', () => {
    const save = keepDigging(keepDigging(newSave(), 'first-paddle', digging), 'wide-berth', digging.slice(1))

    expect(diggingOn(save, 'first-paddle')).toEqual(digging)
    expect(diggingOn(save, 'wide-berth')).toEqual(digging.slice(1))
    expect(diggingOn(save, 'too-close')).toEqual([])
  })

  it.each([['won', won(80, 2)], ['lost', LOST]])('leaves clean sand after a tide is %s, and keeps what was dug for the clip', (_, ending) => {
    const save = tideFinished(keepDigging(newSave(), 'first-paddle', digging), BEACHES[0]!, digging, ending)

    expect(diggingOn(save, 'first-paddle')).toEqual([])
    expect(lastDiggingOn(save, 'first-paddle')).toEqual(digging)
  })

  it('comes back from storage as it went in', () => {
    const save = keepDigging(tideFinished(beat(newSave(), BEACHES.slice(0, 12), 1), BEACHES[0]!, digging, LOST), 'the-moat', digging)

    expect(decodeSave(JSON.parse(JSON.stringify(save)))).toEqual({ ok: true, save })
  })

  it('is not written over when a newer version of the game wrote it', () => {
    expect(decodeSave({ ...newSave(), version: 2 })).toMatchObject({ ok: false, reason: 'future' })
  })

  it('says what is wrong with one that has been damaged', () => {
    expect(decodeSave({ ...newSave(), beatenSinceAd: -4 })).toMatchObject({ ok: false, reason: 'invalid' })
    expect(decodeSave('sand')).toMatchObject({ ok: false, reason: 'invalid' })
  })
})
