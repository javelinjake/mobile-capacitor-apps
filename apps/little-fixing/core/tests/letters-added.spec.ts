import type { Save } from '../src'
import { describe, expect, it, vi } from 'vitest'
import { book, decodeSave, howFull, isKnownLetter, sleep, village } from '../src'
import { ADDED_SINCE, AWAY_JOBS, awayLetter, fromAway, LETTERS_IN_A_LAP, postcardWall } from '../src/rules/away'
import { allOfIt } from './save-with'

/** The game as it would be after an update with one more letter from away in it. */

vi.mock('../src/rules/parts/away.json', async (original) => {
  const { default: written } = await original<{ default: { id: string }[] }>()
  return { default: [...written, { ...written[0]!, id: 'a-new-thing' }] }
})

const NEW = ADDED_SINCE + 1
const SUNDAY_NIGHT = { day: 175, minute: 22 * 60 }
const cards = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `postcard:${index + 1}:neat:1`, day: 60, isRead: true as const }))
const letters = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `away:${index + 1}`, day: 60, isRead: true as const }))
const hasHad = (count: number): Save => allOfIt({ ...SUNDAY_NIGHT, letters: [{ id: 'chapter:other-light', day: 57, isRead: true }, ...allOfIt().letters.filter(({ id }) => /^(?:idea|print):/.test(id)), ...letters(count), ...cards(count)] })
const isOneToMend = (id: string) => id.startsWith('away:')
const nextLetter = (save: Save) => fromAway.due(village, sleep(village, save)).concat(sleep(village, save).letters.slice(save.letters.length).map(({ id }) => id)).filter(isOneToMend)

describe('a letter from away that came with an update', () => {
  it.each([24, 40, 60])('opens the book again for somebody who has had %i of them, and leaves a gap for it', (count) => {
    // 1. Set up: somebody who has had a postcard from all twenty-four places, and some of them twice
    const save = hasHad(count)

    // 2. Do one thing: count them up
    const line = book(village, save).lines.find(({ id }) => id === 'postcards')!

    // 3. Check: one short of one more than there were, and the wall is waiting for it
    expect(AWAY_JOBS).toHaveLength(LETTERS_IN_A_LAP + 1)
    expect([line.done, line.of]).toEqual([24, 25])
    expect(howFull(village, save)).toBe('filling')
    expect(postcardWall(save).at(-1)).toBeNull()
  })

  it.each([24, 40, 60])('is the very next to come for somebody who has had %i, and only comes the once', (count) => {
    // 1. Set up: a Sunday night, and the same with the new one been and gone
    const before = hasHad(count)
    const after = { ...before, letters: [...before.letters, { id: `away:${NEW}`, day: 162, isRead: true as const }] }

    // 2. Do one thing: see what comes in the morning
    const [first, second] = [before, after].map(nextLetter)

    // 3. Check: the new one, and then on from where they had got to
    expect(first).toEqual([`away:${NEW}`])
    expect(second).toEqual([`away:${count + 1}`])
  })

  it('waits until a new player has had the first twenty-four', () => {
    // 1. Set up: somebody who has had three
    const save = hasHad(3)

    // 2. Do one thing: see what comes in the morning
    const next = nextLetter(save)

    // 3. Check: the fourth
    expect(next).toEqual(['away:4'])
  })

  it('changes nothing about a letter anybody has had already', () => {
    // 1. Set up: the number of one from the second time round
    const number = LETTERS_IN_A_LAP + 1

    // 2. Do one thing: see what was in it, and what is in the new one
    const [old, fresh] = [awayLetter(number), awayLetter(NEW)]

    // 3. Check: the first thing again, from the place it always came from, and the new thing from a place of its own
    expect([old.job, old.place, old.lap]).toEqual([AWAY_JOBS[0], 7, 1])
    expect([fresh.job, fresh.place, fresh.lap]).toEqual(['a-new-thing', LETTERS_IN_A_LAP, 0])
  })

  it('fills the book when its postcard is up, and one from a newer game than this is let go', () => {
    // 1. Set up: the new one’s postcard on the wall, and one more from a game nobody has yet
    const save = hasHad(40)
    const stored = { ...save, letters: [...save.letters, { id: `postcard:${NEW}:fine:1`, day: 170, isRead: true as const }, { id: `postcard:${NEW + 1}:fine:1`, day: 170, isRead: true as const }] }

    // 2. Do one thing: open it
    const read = decodeSave(village, stored)

    // 3. Check: full, with only the one it knows
    expect(isKnownLetter(`away:${NEW + 1}`)).toBe(false)
    expect(read.ok && read.value.letters).toHaveLength(stored.letters.length - 1)
    expect(read.ok && howFull(village, read.value)).toBe('full')
  })
})
