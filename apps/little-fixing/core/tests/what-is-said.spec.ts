import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { wayOn } from '../src/play/glance'
import { guide, repairsIn } from '../src/play/guide'
import { whatsOn } from '../src/play/whats-on'
import { ask, asksToday } from '../src/rules/jobs'
import { questsOffered, takeQuest } from '../src/rules/quests'
import { village } from '../src/rules/village'
import { KINDS, playThrough, roughWalks } from '../src/simulate'
import { scenes } from '../src/story/scenes'
import { quiet } from './quest-player'

/** With a repair, a side quest and somebody after a word all on one morning, what the game says first. */

const EIGHT = 8 * 60
const walk = roughWalks(village)
/** That morning in the middle of a real game, played by somebody who gets round to everything. */
const morningOf = (day: number): Save => ({ ...playThrough(village, walk, KINDS[0]!, 2, day - 1).save, day, minute: EIGHT })
/** A morning in January, long after the light came back, with the sledge to be asked about and one thing in the notebook that cracked. */
const january = quiet(60, { minute: EIGHT, asked: ['gate-handle'], fitted: { ...quiet(60).fitted, 'gate-handle': { day: 40, plastic: 'PLA', pieces: 1 } }, seen: scenes.map(({ id }) => id) })
const MORNINGS: [number, () => Save][] = [[3, () => morningOf(3)], [10, () => morningOf(10)], [30, () => morningOf(30)], [60, () => january]]

/** Says yes to one repair, if there is not one in the notebook, and to a side quest. */
function busy(save: Save): Save {
  const [repair] = asksToday(village, save)
  const withRepair = repairsIn(village, save).length > 0 || !repair ? save : ask(village, save, repair.id)
  // Whoever gave you the repair has nothing else to ask while you do it.
  const [quest] = questsOffered(village, withRepair)
  return takeQuest(village, withRepair, quest!.id)
}
const wordsAtTheBottom = (save: Save) => wayOn(village, save, { following: null, isLed: false, here: null }).words

describe('a morning with a bit of everything on it', () => {
  it.each(MORNINGS)('on day %i counts what is broken first, then the side quest, then whoever wants a word', (_, morning) => {
    // 1. Set up: a repair in the notebook, a side quest you have said yes to, and other people about
    const save = busy(morning())

    // 2. Do one thing: read the line at the bottom of the screen, and what the calendar has on today
    const line = wordsAtTheBottom(save)
    const kinds = whatsOn(village, save, save.day).map(({ kind }) => kind).filter(kind => ['to-mend', 'quests', 'after-a-word'].includes(kind))

    // 3. Check: both say the same things in the same order
    expect(line).toMatch(/^\d+ things? to mend, 1 side quest(?:, \d+ (?:person|people) after a word)?$/)
    expect(kinds.slice(0, 2)).toEqual(['to-mend', 'quests'])
    expect(kinds.length).toBe(line.includes('after a word') ? 3 : 2)
  })

  it.each(MORNINGS)('on day %i leads you to the repair before the side quest, and to the side quest once there is no repair', (_, morning) => {
    // 1. Set up: the same morning, and the same with the repairs crossed off
    const save = busy(morning())
    const repairs = repairsIn(village, save)
    const [quest] = Object.entries(save.quests).filter(([, { day }]) => day === save.day).map(([id]) => id)
    const only = { ...save, boxes: [], plates: [], asked: save.asked.filter(id => !repairs.includes(id)), lastFitted: Object.fromEntries(village.parts.map(({ who }) => [who, save.day])) }

    // 2. Do one thing: ask what to do next on each
    const [first, then] = [guide(village, save), guide(village, only)]

    // 3. Check: not the side quest, and then exactly what the side quest says it is
    const next = guide(village, only, quest!)
    expect(first.words).not.toBe(next.words)
    expect(then).toEqual(next)
  })
})
