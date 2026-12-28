import type { BigDayWords } from '../src'
import type { SetUp } from '../src/rules/big-day-set-ups'
import { describe, expect, it } from 'vitest'
import { bigDayWords, setUps, village } from '../src'
import { bigDaysToMake, checkBigDays } from '../src/check'

/** What `check` tells somebody who is making the next big day. */

/** The Long Table, with one thing about it changed. */
function withChanged({ plan, words }: { plan?: Partial<SetUp>, words?: Partial<BigDayWords> }) {
  const id = 'long-table'
  return checkBigDays(village, { [id]: { ...setUps[id]!, ...plan } }, { [id]: { ...bigDayWords[id]!, ...words } })
}
const { comes, things, ends } = setUps['long-table']!

describe('what is wrong with a big day', () => {
  it('is nothing, for every one there is so far', () => {
    // 1. Set up: the ones in the game
    // 2. Do one thing: check them
    const wrong = checkBigDays(village)

    // 3. Check: nothing to put right
    expect(wrong).toEqual([])
  })

  it('is not that nobody has made it yet: that is only a name on the calendar', () => {
    // 1. Set up: nobody has made anything
    // 2. Do one thing: check, and ask what is left to do
    const [wrong, toMake] = [checkBigDays(village, {}, {}), bigDaysToMake({}, {})]

    // 3. Check: nothing is wrong, and the list has every one of them on it by its name
    expect(wrong).toEqual([])
    expect(toMake).toContain('The Long Table')
    expect(toMake.length).toBeGreaterThan(10)
  })

  it.each<[string, Parameters<typeof withChanged>[0], RegExp]>([
    ['somebody standing where there is something', { plan: { comes: comes.map(comer => comer.who === 'Kit' ? { ...comer, at: [30, 20] } : comer) } }, /Kit cannot stand at 30, 20/],
    ['two people on one spot', { plan: { comes: comes.map(comer => comer.who === 'Kit' ? { ...comer, at: comes[0]!.at } : comer) } }, /is standing on somebody/],
    ['something put out across the way through', { plan: { things: [...things, { id: 'wall', room: 'harbour', at: [22, 17, 1, 10] }] } }, /there is no way across|is blocked|cannot be got to/],
    ['nothing to start it with', { plan: { things: things.map(({ starts, ...thing }) => thing) } }, /nothing to press A on to start it/],
    ['a way it can go that nobody says anything about', { plan: { ends: { ...ends, sideways: [] } } }, /“sideways” has no words/],
    ['somebody who comes and has nothing to say', { words: { during: {} } }, /Mags has nothing to say while it is on/],
    ['nobody to tell you about it', { words: { news: {} } }, /three people to mention it/],
    ['nobody to lend you what you did not print', { words: { lent: [] } }, /nobody lends you/],
    ['nobody who remembers last year', { words: { ends: Object.fromEntries(Object.entries(bigDayWords['long-table']!.ends).map(([went, end]) => [went, { ...end, lastYear: {} }])) } }, /nobody remembers “gravy” a year later/],
  ])('is found when there is %s', (_, change, expected) => {
    // 1. Set up: a good one, with one thing wrong
    // 2. Do one thing: check it
    const wrong = withChanged(change)

    // 3. Check: it says so, and says which day
    expect(wrong.join('\n')).toMatch(expected)
    expect(wrong.every(problem => problem.startsWith('The Long Table: '))).toBe(true)
  })

  it('is half a day: words with no set-up, or a set-up with no words', () => {
    // 1. Set up: one of each
    const id = 'long-table'

    // 2. Do one thing: check both
    const [noWords, noPlan] = [checkBigDays(village, { [id]: setUps[id]! }, {}), checkBigDays(village, {}, { [id]: bigDayWords[id]! })]

    // 3. Check: each names the file that is not there
    expect(noWords.join()).toContain('core/src/story/big-days/long-table.ts')
    expect(noPlan.join()).toContain('core/src/rules/big-days/long-table.json')
  })
})
