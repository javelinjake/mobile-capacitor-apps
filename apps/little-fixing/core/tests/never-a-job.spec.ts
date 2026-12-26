import type { Save } from '../src'
import { describe, expect, it } from 'vitest'
import { DUCKS, finds, guide, labelFor, lyingOn, OPENS_WITH, rooms, whatsOn } from '../src'
import { village } from '../src/rules/village'
import { everywhere, fitted, saveWith } from './save-with'

const FULL_BAG = { day: 8, taken: [], bits: 10 }
const EVERY_DAY = Array.from({ length: 30 }, (_, index) => 9 + index)
/** Both games mended, and the whole village open. */
const outAndAbout = (changes: Partial<Save>) => saveWith({ hasTicket: true, open: everywhere, fitted: fitted('gate-handle', 'big-wheel-gear', ...Object.values(OPENS_WITH)), seen: ['first-morning'], ...changes })

describe('the beach and the pier’s games', () => {
  it('are never something the line at the bottom or the calendar tells you to do', () => {
    // 1. Set up: a month of days with a beach to comb, a bag to sort and two free goes, and the same days with all of it done
    const waiting = EVERY_DAY.map(day => outAndAbout({ day, beach: FULL_BAG }))
    const done = EVERY_DAY.map(day => outAndAbout({ day, goes: { 'hook-a-duck': { day, tries: 1, won: 'egg' }, 'claw': { day, tries: 1, won: 'egg' } } }))

    // 2. Do one thing: read both, on every one of those days
    const read = [waiting, done].map(days => days.map(save => [guide(village, save).words, whatsOn(village, save, save.day)]))

    // 3. Check: there was plenty to find, and neither of them says a word about it
    expect(waiting.some(save => lyingOn(save, 'tideline').length > 0)).toBe(true)
    expect(labelFor(village, waiting[0]!, { thing: rooms.arcade.things.find(({ use }) => use.kind === 'part' && use.part === OPENS_WITH.claw)! })).toBe('Have a go on the claw')
    expect(read[0]).toEqual(read[1])
  })

  it('keep what they give you apart: no find in the tray is a duck for the bath', () => {
    // 1. Set up: everything the tide can bring, and every duck there is to win
    const [tide, ducks] = [finds, DUCKS].map(list => new Set<string>(list.map(({ id }) => id)))

    // 2. Do one thing: look for anything that is both
    const both = [...tide!].filter(id => ducks!.has(id) || id.startsWith('duck-'))

    // 3. Check: twenty-four of one, nine of the other, and nothing in common, because the save counts them in one list
    expect([tide!.size, ducks!.size, both]).toEqual([24, 9, []])
  })
})
