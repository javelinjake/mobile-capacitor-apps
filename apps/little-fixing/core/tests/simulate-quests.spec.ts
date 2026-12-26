import type { Village } from '../src'
import type { Played } from '../src/simulate/play'
import { describe, expect, it } from 'vitest'
import { answerTo, houseSteps, isOver, placeSets, village } from '../src'
import { ALWAYS_WRONG, DOES_EVERY_QUEST, KINDS, playThrough, roughWalks } from '../src/simulate'

/** Whole games with side quests in them: by somebody who does every one, and by somebody who never does. */

const walk = roughWalks(village)
const everything = KINDS[0]!
const { list } = village.quests

describe('somebody who does every side quest', () => {
  it.each(DOES_EVERY_QUEST)('$name: gets to the end of all 19, and of everything else', (kind) => {
    // 1. Set up: a village, and which of the two answers they always give
    const which = kind.quests === 'first' ? 0 : 1

    // 2. Do one thing: play until there is nothing left to do
    const { save, finished } = playThrough(village, walk, kind, 1)

    // 3. Check: all done inside the first year and a bit, with the answer they gave each time and everything the house and the seven places give
    expect(finished).toBe(true)
    expect(list.filter(quest => !isOver(save, quest)).map(({ id }) => id)).toEqual([])
    expect(list.map(({ id }) => answerTo(save, id))).toEqual(list.map(({ answers }) => answers![which]))
    expect(Object.keys(save.designs)).toHaveLength(2)
    expect(save.rewards).toEqual(expect.arrayContaining([...houseSteps, ...placeSets].map(({ reward }) => reward)))
  })

  it('still brings the light back in the days it takes anybody', () => {
    // 1. Set up: three villages, for somebody who does every side quest and somebody who does none
    const seeds = [1, 2, 3]
    const lightOn = (kind: typeof everything, seed: number) => playThrough(village, walk, kind, seed).save.fitted['lens-gear']!.day

    // 2. Do one thing: see what day the lens turns for each
    const days = seeds.map(seed => [lightOn(DOES_EVERY_QUEST[0]!, seed), lightOn(everything, seed)] as const)

    // 3. Check: within three days either way, because a few more walks are all it is
    expect(days.filter(([doing, skipping]) => Math.abs(doing - skipping) > 3)).toEqual([])
  })
})

describe('somebody who skips every side quest', () => {
  it('mends the same things on the same days as in a village with none, for a few minutes of “Not now”', () => {
    // 1. Set up: the village, and the same one with no side quests written
    const none: Village = { ...village, quests: { ...village.quests, list: [] } }

    // 2. Do one thing: play both, for somebody sensible and for somebody who always picks the wrong plastic
    const games = [everything, ALWAYS_WRONG].map(kind => [village, none].map(where => playThrough(where, walk, kind, 4)))

    // 3. Check: every place opened and the light came back on the same day, nothing is half begun, and it cost less than a quarter of an hour in all
    const lightOn = ({ save }: Played) => save.fitted['lens-gear']!.day
    for (const [withThem, without] of games as [Played, Played][]) {
      expect(withThem.finished).toBe(true)
      expect([withThem.opened, lightOn(withThem), withThem.save.day]).toEqual([without.opened, lightOn(without), without.save.day])
      expect(Object.values(withThem.save.quests).filter(({ step }) => step > 0)).toEqual([])
      expect(Math.abs(withThem.seconds - without.seconds) / 60).toBeLessThan(15)
    }
  })
})
