import type { FactId } from '../src/content/facts'
import type { Save } from '../src/types'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MOTIONS } from '../src/content/motions'
import { decodeSave, SAVE_VERSION } from '../src/save/decode'
import { newSave } from '../src/save/new-save'
import { byLawsInForce, canStand, clearProgress, decideMotion, isInTheChair, mendSave, nextPage, stand } from '../src/save/play'
import { decisions, saveWith, termWith } from './test-helpers'

/** A real save from version one, in the middle of a term. Never edit it: it stands for every phone out there. */
const FIRST_SAVE = JSON.parse(readFileSync(new URL('./fixtures/save-v1.json', import.meta.url), 'utf8')) as Save

function decoded(raw: unknown): Save {
  const read = decodeSave(raw)
  if (!read.ok)
    throw new Error(read.detail ?? read.reason)
  return read.save
}

/** A save one motion away from the ducks taking over. */
function aboutToEnd(facts: FactId[] = []): Save {
  const save = saveWith({ termsPlayed: 2, bestMonths: 4, bought: true })
  return { ...save, term: termWith({ number: 3, count: 21, ducks: 99, facts, current: 'lake', decisions: decisions(21) }) }
}

describe('by-laws', () => {
  // The next chair inherits your lake.
  it('carry the last three facts into the next term, and no more', () => {
    const ended = decideMotion(MOTIONS, aboutToEnd(['shed', 'pothole', 'statue']), 'yes')
    const next = stand(MOTIONS, ended, 5)

    expect(ended.byLaws).toEqual(['pothole', 'statue', 'lake'])
    expect(next.term?.facts).toEqual(['pothole', 'statue', 'lake'])
  })

  // The first minutes read them out. One that has been undone by then is not in force.
  it('are read out only while they still stand', () => {
    const save = saveWith({ byLaws: ['shed', 'lake'], term: termWith({ facts: ['lake', 'statue'] }) })

    expect(byLawsInForce(save)).toEqual(['lake'])
    expect(byLawsInForce(newSave())).toEqual([])
  })
})

describe('the end of a term', () => {
  // Everything somebody found is written down on the motion that ended it, not when they press a button later.
  it('keeps the ending, the months and the count', () => {
    const ended = decideMotion(MOTIONS, aboutToEnd(), 'yes')

    expect(ended.term?.ending).toBe('ducks-majority')
    expect(ended.term?.endingIsNew).toBe(true)
    expect(ended.endings).toEqual(['ducks-majority'])
    expect(ended.termsPlayed).toBe(3)
    expect(ended.bestMonths).toBe(6)
    expect(isInTheChair(ended)).toBe(false)
  })

  // "New ending" should only ever be said once.
  it('does not call an ending new the second time', () => {
    const ended = decideMotion(MOTIONS, { ...aboutToEnd(), endings: ['ducks-majority'] }, 'yes')

    expect(ended.term?.endingIsNew).toBe(false)
    expect(ended.endings).toEqual(['ducks-majority'])
  })

  // The ending stays on screen, and tapping its card again does nothing.
  it('decides nothing more once it is over', () => {
    const ended = decideMotion(MOTIONS, aboutToEnd(), 'yes')

    expect(decideMotion(MOTIONS, ended, 'yes')).toBe(ended)
    expect(nextPage(MOTIONS, ended)).toBe(ended)
  })
})

describe('the free term', () => {
  // The whole first term is free however long it lasts. The second needs a vote.
  it('lets anybody stand once, and only a buyer stand again', () => {
    expect(canStand(newSave())).toBe(true)
    const ended = decideMotion(MOTIONS, { ...aboutToEnd(), bought: false }, 'yes')

    expect(canStand(ended)).toBe(false)
    expect(canStand({ ...ended, bought: true })).toBe(true)
  })

  // Clearing the game is for starting over, not for getting another free term. A purchase survives it.
  it('is still used, and a purchase still made, after everything else is cleared', () => {
    const cleared = clearProgress(decideMotion(MOTIONS, aboutToEnd(), 'yes'))

    expect(cleared).toEqual({ ...newSave(), bought: true, freeTermUsed: true })
    expect(canStand({ ...cleared, bought: false })).toBe(false)
  })
})

describe('what has been seen', () => {
  // The regulars page and the two-term rest both read from this.
  it('notes each motion and its regular as it is brought', () => {
    const save = stand(MOTIONS, newSave(), 3)
    const second = decideMotion(MOTIONS, save, 'yes')

    expect(save.lastSeen).toEqual({ welcome: 1 })
    expect(save.regularsMet).toEqual(['rook'])
    expect(second.lastSeen[second.term!.current]).toBe(1)
  })
})

describe('decodeSave', () => {
  // Never lose somebody’s endings. This file was written by version one and must open for ever.
  it('still opens a save from version one', () => {
    const save = decoded(FIRST_SAVE)

    expect(save.endings).toEqual(FIRST_SAVE.endings)
    expect(save.term).toEqual(FIRST_SAVE.term)
    expect(save.settings).toEqual(FIRST_SAVE.settings)
  })

  // What goes in must come out, or saving would slowly change the game.
  it('reads back exactly what was written', () => {
    const save = decideMotion(MOTIONS, stand(MOTIONS, newSave(), 11), 'yes')

    expect(decoded(JSON.parse(JSON.stringify(save)))).toEqual(save)
  })

  // An older build must not write over a newer save and lose what it can’t read.
  it('leaves a save from a newer version alone', () => {
    expect(decodeSave({ ...newSave(), version: SAVE_VERSION + 1 })).toEqual({ ok: false, reason: 'future' })
  })

  // If an ending is ever renamed, somebody loses that one and not the other seven.
  it('forgets things it has never heard of and keeps the rest', () => {
    const save = decoded({ ...newSave(), endings: ['full-year', 'eaten-by-swans'], byLaws: ['lake', 'moat'] })

    expect(save.endings).toEqual(['full-year'])
    expect(save.byLaws).toEqual(['lake'])
  })

  // A setting added next year should not lock anybody out of the save they have today.
  it('fills in a setting that the save is too old to have', () => {
    const { sound: _sound, ...older } = newSave().settings

    expect(decoded({ ...newSave(), settings: { ...older, largePrint: true } }).settings).toEqual({ ...newSave().settings, largePrint: true })
  })

  // A broken term costs the term. It must not cost the collection.
  it('drops a term it can’t read and keeps everything found before it', () => {
    const save = decoded({ ...newSave(), endings: ['full-year'], term: { number: 'two' } })

    expect(save.term).toBeUndefined()
    expect(save.endings).toEqual(['full-year'])
  })

  // Something that was never a save has to be said to be one, so the game can keep a copy and start fresh.
  it('refuses something that is not a save', () => {
    expect(decodeSave('hello')).toMatchObject({ ok: false, reason: 'invalid' })
    expect(decodeSave({ version: 1, endings: 'all of them' })).toMatchObject({ ok: false, reason: 'invalid' })
  })
})

describe('walking out of a term', () => {
  // It counts for nothing, but the chair has been welcomed once and doesn't need telling again.
  it('starts the next one, without the welcome', () => {
    const next = stand(MOTIONS, stand(MOTIONS, newSave(), 1), 2)

    expect(next.term).toMatchObject({ number: 2, count: 0 })
    expect(next.term?.current).not.toBe('welcome')
    expect(next).toMatchObject({ termsPlayed: 0, endings: [] })
  })
})

describe('mendSave', () => {
  // If a motion is cut in an update, a term stuck on it would have nothing to show.
  it('puts down a term whose motion is no longer in the game', () => {
    const stuck = saveWith({ endings: ['full-year'], term: termWith({ current: 'cut-in-version-two' }) })

    expect(mendSave(MOTIONS, stuck).term).toBeUndefined()
    expect(mendSave(MOTIONS, stuck).endings).toEqual(['full-year'])
    expect(mendSave(MOTIONS, aboutToEnd())).toMatchObject({ term: { current: 'lake' } })
  })

  // The minutes add up what every motion did. With one missing they could not be written.
  it('puts down a term with decisions missing', () => {
    const holed = saveWith({ term: termWith({ current: 'lake', count: 16, decisions: decisions(15) }) })

    expect(mendSave(MOTIONS, holed).term).toBeUndefined()
  })
})
