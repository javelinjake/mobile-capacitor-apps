import type { Quest, Village } from '../src'
import { describe, expect, it } from 'vitest'
import { village } from '../src'
import { checkVillage, villageWords } from '../src/check'

/** What `pnpm check` says about a side quest that is not finished, so whoever writes the next one is told what to do. */

const words = villageWords(village)
const known = checkVillage(village, words)
/** The same village with one quest changed. */
function withQuest(id: string, changes: Partial<Quest>): Village {
  return { ...village, quests: { ...village.quests, list: village.quests.list.map(quest => quest.id === id ? { ...quest, ...changes } : quest) } }
}
const news = (changed: Village) => checkVillage(changed, words).filter(problem => !known.includes(problem))
const gull = village.quests.list.find(({ id }) => id === 'the-gull')!

describe('the check on side quests', () => {
  it('finds nothing wrong with the 19 there are, and reads every word of them', () => {
    // 1. Set up: a line from each corner of a quest: asking, not now, a step, a button, an answer and what it says for good
    const lines = ['That gull’s stealing chips. It isn’t just grabbing them, either. It’s got a system.', 'No, that’s fair. It’s mostly the small chips.', 'Watch the gull', 'An owl, to frighten it', 'Two gulls, side by side. One of them’s plastic. The other one hasn’t mentioned it.']

    // 2. Do one thing: look for each in what the check reads
    const read = lines.map(line => words.lines.some(({ words: said }) => said === line))

    // 3. Check: all of it, and no quest is in the list of things to put right
    expect(read).toEqual(lines.map(() => true))
    expect(village.quests.list).toHaveLength(19)
    expect(known.filter(problem => !/^(?:Dodgem corner|Guard’s whistle)/.test(problem))).toEqual([])
  })

  it('says which step has the wrong words, or none', () => {
    // 1. Set up: the gull with its look and its choice the wrong way round, and with a step too many
    const [hear, look, choose, make] = gull.steps as [Quest['steps'][number], Quest['steps'][number], Quest['steps'][number], Quest['steps'][number]]
    const changed = [[hear, choose, look, make], [hear, look, choose, make, { kind: 'give' as const }]].map(steps => withQuest('the-gull', { steps }))

    // 2. Do one thing: check each
    const found = changed.map(news)

    // 3. Check: it says which, by number, the way you would count them
    expect(found[0]).toContain('The gull: step 2 is “choose”, and its words are for “look”')
    expect(found[1]).toContain('The gull: has 4 steps after the asking, and words for 3')
  })

  it('says when a step sends you to something that is not there', () => {
    // 1. Set up: the perch taken off the map, and a perch that is only there for the owl
    const perch = gull.things.find(({ part }) => part)!
    const changed = [gull.things.filter(thing => thing !== perch), gull.things.map(thing => thing === perch ? { ...perch, answer: 'owl' } : thing)].map(things => withQuest('the-gull', { things }))

    // 2. Do one thing: check each
    const found = changed.map(news)

    // 3. Check: both are caught, because either answer has to have somewhere to go
    expect(found).toEqual(Array.from({ length: 2 }, () => ['The gull: step 4, “decoy-bird”, is nowhere on the maps by then']))
  })

  it('says when it waits for something that can never happen', () => {
    // 1. Set up: the gull after a part, a scene and a month that will not do
    const changed = [{ needs: ['chip-fork'] }, { seen: ['gull-wedding'] }, { month: 'January' as const }].map(change => withQuest('the-gull', change))

    // 2. Do one thing: check each
    const found = changed.map(news)

    // 3. Check: each in plain words
    expect(found).toEqual([
      ['The gull: waits for “chip-fork”, which can never be mended'],
      ['The gull: waits for “gull-wedding”, which is not a scene'],
      ['The gull: starts on day 16, which is in July and not in January'],
    ])
  })

  it('says when what you are given is not a present, or a part and its skill do not go together', () => {
    // 1. Set up: a spool of Beach, which is only ever your own, a drawing of nothing, and a stopper that forgot to say how it fits
    const changed = [
      withQuest('the-gull', { gives: { finish: 'beach' } }),
      withQuest('the-gull', { gives: { design: 'chip-fork' } }),
      { ...village, extras: village.extras.map(part => part.id === 'bottle-stopper' ? { ...part, fit: undefined } : part) },
    ]

    // 2. Do one thing: check each
    const found = changed.map(news)

    // 3. Check: each in plain words
    expect(found).toEqual([
      ['The gull: gives a spool of Beach, which is only ever your own'],
      ['The gull: gives the design “chip-fork”, which has no name'],
      [
        'Stopper has a clue about its fit, and nothing asks for it',
        'Stopper asks for fit, and does not say what that goes by',
        'Stopper has words for when it is too loose, and it never does',
        'The bottle: Stopper asks for the skill “fit”, and does not say how',
      ],
    ])
  })
})
