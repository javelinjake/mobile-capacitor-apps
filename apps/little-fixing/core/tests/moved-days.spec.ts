import type { Save } from '../src'
import { describe, expect, it } from 'vitest'
import { decodeSave, find, findQuest, isDone, isTooEarly, isUnderWay, measure, press, rooms, village } from '../src'
import { everywhere, fitted, plenty, saveWith } from './save-with'

/**
 * Somebody can be half way through a job when an update moves the day it is asked for. These were moved later in the
 * finishing pass, with a day on which they could already be in somebody's notebook: anything moved sooner is only there sooner.
 */
const MOVED_LATER: [string, number][] = [
  ['queue-post-tops', 12],
  ['ghost-train-jaw', 32],
  ['water-butt-tap', 9],
  ['helter-skelter-hooks', 17],
  ['candyfloss-guard', 17],
  ['bench-end-caps', 23],
]

/** Stored, and opened again by the game as it is now. */
function opened(save: Save): Save {
  const read = decodeSave(village, JSON.stringify(save))
  if (!read.ok)
    throw new Error(read.detail)
  return read.value
}

describe('a village stored half way through something whose day has moved', () => {
  it.each(MOVED_LATER)('goes on with the %s on day %i, though nobody would ask for it yet', (id, day) => {
    // 1. Set up: it is in the notebook already, and today is before the day it is asked for now
    const part = find(village, id)
    const save = opened(saveWith({ day, minute: 600, hasTicket: true, open: everywhere, spools: plenty, fitted: fitted('gate-handle', ...part.needs), asked: [id] }))
    const thing = Object.values(rooms).flatMap(({ things }) => things).find(({ use }) => use.kind === 'part' && use.part === id)!

    // 2. Do one thing: go up to it to measure it, and again with what it needs in your hands
    const before = press(village, save, { thing }, 0)
    const pieces = Array.from({ length: part.pieces ?? 1 }, () => ({ part: id, plastic: part.plastic }))
    const after = press(village, { ...measure(save, id), carrying: pieces }, { thing }, 0)

    // 3. Check: it is too early for anybody else, and here it is measured, fitted and paid for as it always was
    expect(isTooEarly(save, part)).toBe(true)
    expect(before.then).toEqual({ kind: 'measure', part: id })
    expect(isDone(village, after.save, id)).toBe(true)
    expect(after.save.cash).toBe(save.cash + part.pays)
  })

  it('goes on with the shelf for swapping books, and what was said about it', () => {
    // 1. Set up: Pat asked on day 11, and a place for it has been chosen
    const quest = findQuest(village, 'swap-shelf')!
    const so = { step: 3, day: 11, answer: 'gate' }

    // 2. Do one thing: open it the morning after
    const save = opened(saveWith({ day: 12, hasTicket: true, open: everywhere, fitted: fitted('gate-handle'), quests: { 'swap-shelf': so }, asked: ['shelf-brackets'] }))

    // 3. Check: still under way, on the same step, with the brackets in the notebook
    expect(isUnderWay(save, quest)).toBe(true)
    expect(save.quests['swap-shelf']).toEqual(so)
    expect(save.asked).toEqual(['shelf-brackets'])
  })
})
