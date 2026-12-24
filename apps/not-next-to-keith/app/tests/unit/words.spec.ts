import { newSave, pickUpWhereLeft } from '@ld/not-next-to-keith-core'
import { describe, expect, it } from 'vitest'
import { canTell, newsAbout } from '@/features/family/family-news'
import { LESSONS } from '@/features/table/lessons'
import { dropInto, sitDownToPlay, tapGuest } from '@/features/table/table-state'
import { tipFor } from '@/features/table/tips'
import { captionFor } from '@/lib/share/caption'
import { A_RESULT, FIRST_WEDDING, saveWith, PRIYA_AND_TOM as wedding } from './helpers'

const start = sitDownToPlay(pickUpWhereLeft(newSave(), wedding))

/** Everybody where the answer puts them. */
function everyoneSeated() {
  return wedding.answer.reduce((state, person, chair) => dropInto(wedding, state, person, chair), start)
}

describe('the tip under the clues', () => {
  // It is always about what the player can do next.
  it('explains the first move, then who is picked up', () => {
    expect(tipFor(wedding, start, true)).toBe('Drag them to a chair, or tap and tap')
    expect(tipFor(wedding, tapGuest(wedding, start, 'nan'), true)).toBe('Nan’s picked up. Two clues are outlined.')
  })

  // With clashes hidden, the tip must not give away whether a full table is right.
  it('says nothing about whether a full table is right when clashes are hidden', () => {
    expect(tipFor(wedding, everyoneSeated(), true)).toBe('Nobody move.')
    expect(tipFor(wedding, everyoneSeated(), false)).toBe('Everyone’s sitting. Happy with that?')
  })
})

// Nan has something to say if Keith goes in the wrong place at the first wedding.
it('has Nan change her tune at the first wedding once Keith has moved', () => {
  const first = sitDownToPlay(pickUpWhereLeft(newSave(), FIRST_WEDDING))
  const { says } = LESSONS.first!
  expect(says(first)).toContain('Drag Keith over there')
  expect(says(dropInto(FIRST_WEDDING, first, 'keith', 5))).toContain('Not there, love')
})

describe('the words on the share picture', () => {
  // A daily carries its date and the run. The streak only counts dailies.
  it('says which wedding, how much Keith moved, and the run', () => {
    const save = saveWith({ streak: 13, lastDaily: '2026-12-24' })
    expect(captionFor(wedding, A_RESULT, save, '2026-12-24')).toEqual({
      title: 'Priya and Tom, 24 December',
      boast: 'I moved Keith six times',
      signature: 'Not Next to Keith, 13 weddings running',
    })
  })

  // An archive wedding has no date and proves nothing about a run.
  it('leaves the run off an archive wedding', () => {
    const caption = captionFor({ ...wedding, id: 'hall-01' }, A_RESULT, saveWith({ streak: 13, lastDaily: '2026-12-24' }), '2026-12-24')
    expect(caption.title).toContain('Priya and Tom')
    expect(caption.signature).toBe('Not Next to Keith')
  })

  // The picture is sent to people who have not played yet, so no guest but Keith may be named.
  it('never names a guest', () => {
    const { boast, signature } = captionFor(wedding, A_RESULT, saveWith({}), '2026-12-24')
    for (const guest of ['Jean', 'Nan', 'Mo', 'Dev', 'Sofia'])
      expect(boast + signature).not.toContain(guest)
  })
})

describe('the family album', () => {
  // The wait for the next piece is in weddings, and the last piece is a surprise.
  it('says how long until the next piece of a story', () => {
    expect(newsAbout('keith', saveWith({ feuds: { keith: 4 } }))).toMatchObject({ found: 3, nextPiece: 'Two more weddings to find out' })
    expect(newsAbout('jean', saveWith({ feuds: { keith: 5 } }))!.nextPiece).toBe('One more wedding to find out')
    expect(newsAbout('jean', saveWith({ feuds: { keith: 8 } }))!.nextPiece).toBe('The last piece')
  })

  // Somebody's feud stays a mystery until both of them have turned up.
  it('tells a story only once both people have been met', () => {
    const save = saveWith({ met: ['keith'] })
    expect(canTell(newsAbout('keith', save)!, save)).toBe(false)
    const both = saveWith({ met: ['keith', 'jean'] })
    expect(canTell(newsAbout('keith', both)!, both)).toBe(true)
  })

  // Not everybody has fallen out with somebody.
  it('has no story for somebody with no feud', () => {
    expect(newsAbout('tom', saveWith({}))).toBeNull()
  })
})
