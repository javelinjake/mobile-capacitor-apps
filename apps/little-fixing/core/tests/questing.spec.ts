import type { Save } from '../src'
import { describe, expect, it } from 'vitest'
import { answerTo, decodeSave, find, findQuest, guide, isOver, labelFor, nextForQuest, partWords, press, questAnswered, questLeft, questsOffered, questTaken, questWords, repairsIn, rooms, sleep, stepOf, talkLabel, talkTo, village, wantsYou, wayOn } from '../src'
import { doQuest, quiet, readyFor } from './quest-player'
import { fitted } from './save-with'

/** Side quests the way you play them: talking to people, pressing A on things, and following the line at the bottom. */

const { list } = village.quests
const both = list.flatMap(quest => ([0, 1] as const).map(answer => [quest.id, quest.answers![answer], answer] as const))
const words = (says: { words: string }[]) => says.map(line => line.words)
/** The thing it ends up as: where the part they had you make went. */
function thingAfter(id: string, save: Save) {
  const quest = findQuest(village, id)!
  const things = quest.things.filter(({ part }) => part).map(({ id: name, room }) => rooms[room as 'cafe'].things.find(thing => thing.id === name)!)
  return things.find(({ when }) => when!(save))!
}

describe('each side quest', () => {
  it.each(both)('%s can be done from asking to thank you, answering “%s”', (id, choice, answer) => {
    // 1. Set up: the day it comes up, and "Not now" said to it first
    const { who } = findQuest(village, id)!
    const asked = talkTo(village, readyFor(id), who)
    const refused = questLeft(village, asked.save, id)
    const later = { ...refused.save, day: refused.save.day + 3 }

    // 2. Do one thing: do it, going only where the line at the bottom sends you
    const { save, says } = doQuest(later, id, answer)

    // 3. Check: it is over, you were heard, the end of it was told, and there was something for it
    const { ends } = questWords[id]!.answers[choice]!
    expect(asked.then).toEqual({ kind: 'quest', quest: id })
    expect(words(refused.says)).toEqual(words(questWords[id]!.notNow))
    expect([isOver(save, findQuest(village, id)!), answerTo(save, id)]).toEqual([true, choice])
    expect(words(says)).toEqual(expect.arrayContaining(words(ends)))
    expect(words(says).at(-1)).toContain(`And from ${who}, `)
    expect(save.cash).toBeGreaterThan(later.cash)
  })

  it.each(both)('%s says “%s” for ever, when you look at what you made', (id, choice, answer) => {
    // 1. Set up: one done, and the game closed and opened a year later
    const { save } = doQuest(readyFor(id), id, answer)
    const opened = decodeSave(village, JSON.stringify({ ...save, day: save.day + 84 }))
    const kept = opened.ok ? opened.value : save

    // 2. Do one thing: look at it
    const thing = thingAfter(id, kept)
    const { says } = press(village, kept, { thing }, 0)

    // 3. Check: what it says goes with the answer you gave, and the other one is never mentioned
    expect(opened.ok).toBe(true)
    expect(labelFor(village, kept, { thing })).toMatch(/^Look at /)
    expect(words(says)).toEqual([questWords[id]!.answers[choice]!.after])
  })
})

describe('what you made', () => {
  it('is called what it is now, and no longer what was missing', () => {
    // 1. Set up: every one done, with each answer
    const over = both.map(([id, , answer]) => doQuest(readyFor(id), id, answer).save)

    // 2. Do one thing: read what A says beside each
    const labels = over.map((save, index) => labelFor(village, save, { thing: thingAfter(both[index]![0], save) }))

    // 3. Check: the knight is a chess set and the ghosts are two ghosts, and nothing is a gap, a slot or empty any more
    expect(labels).toContain('Look at the chess set')
    expect(labels.filter(label => label === 'Look at the two ghosts')).toHaveLength(2)
    expect(labels.filter(label => /empty|gap|slot|bank|stand$/.test(label))).toEqual([])
  })
})

describe('somebody with a side quest', () => {
  it('has a bubble while they are asking, and while they are waiting to hear, and not in between', () => {
    // 1. Set up: Mags, with a bottle on the beach
    const start = readyFor('the-bottle')
    const taken = questTaken(village, start, 'the-bottle').save
    const found = { ...taken, quests: { ...taken.quests, 'the-bottle': { step: 2, day: 19 } } }

    // 2. Do one thing: see whether she wants you at each step
    const wants = [start, taken, found].map(save => wantsYou(village, save).includes('Mags'))

    // 3. Check: to ask, and to be given it. Looking for it is up to you
    expect(wants).toEqual([true, false, true])
    expect(talkLabel(village, found, 'Mags')).toBe('Give Mags the bottle')
  })

  it('says in their own way that you have not done it yet', () => {
    // 1. Set up: Kit’s gull, not looked at yet, with nothing else asked for
    const save = questTaken(village, readyFor('the-gull'), 'the-gull').save

    // 2. Do one thing: talk to Kit
    const { says } = talkTo(village, save, 'Kit')

    // 3. Check: where the gull is, and not the weather
    expect(says).toEqual([{ who: 'Kit', words: 'It’s on the roof. Don’t point. It hates that.' }])
  })

  it('talks it over on the spot if they are there, and otherwise you go and find them', () => {
    // 1. Set up: Sunita is in the café with her table. Dev is asleep, and his bus stop is out in the street
    const table = questTaken(village, readyFor('wobbly-table'), 'wobbly-table').save
    const stop = questTaken(village, readyFor('dark-stop'), 'dark-stop').save
    const [tableIs, stopIs] = [['cafe', 'wobbly-table'], ['street', 'dark-stop']].map(([room, name]) => rooms[room as 'cafe'].things.find(({ id }) => id === name)!)

    // 2. Do one thing: look at each
    const leaned = press(village, table, { thing: tableIs! }, 0, [{ who: 'Sunita', at: { x: 8, y: 1 } }])
    const looked = press(village, stop, { thing: stopIs! }, 0, [{ who: 'Len', at: { x: 30, y: 17 } }])

    // 3. Check: her page opens at once. He is one more walk, and the line says so
    expect(leaned.then).toEqual({ kind: 'quest', quest: 'wobbly-table' })
    expect(looked.then).toBeUndefined()
    expect(nextForQuest(village, looked.save, findQuest(village, 'dark-stop')!)).toEqual({ words: 'Tell Dev where the light should go', to: { who: 'Dev' } })
  })

  it('tells you the end of it even when they could not come, and nobody else speaks from another room', () => {
    // 1. Set up: Ida’s rack in your hands, with only Len about, and then with Ida and Bex there
    const save = readyFor('postcards', { quests: { postcards: { step: 3, day: 52, answer: 'in-order' } }, asked: ['postcard-rack'], measured: ['postcard-rack'], carrying: [{ part: 'postcard-rack', plastic: 'PLA' }] })
    const thing = rooms.dome.things.find(({ id }) => id === 'postcard-drawer')!
    const near = { x: 3, y: 5 }

    // 2. Do one thing: fit it, with each of them watching
    const [alone, together] = [[{ who: 'Len' as const, at: near }], [{ who: 'Ida' as const, at: near }, { who: 'Bex' as const, at: near }]].map(people => press(village, save, { thing }, 0, people).says.map(({ who }) => who))

    // 3. Check: Ida has the last word both times, and Bex only when she is there
    expect([alone!.includes('Ida'), alone!.includes('Bex')]).toEqual([true, false])
    expect(together!.includes('Bex')).toBe(true)
  })
})

describe('on the page', () => {
  it('a choice you walk away from is still there, and an answer is only ever given once', () => {
    // 1. Set up: Dov’s bell, which goes straight to the choice, and the page closed on it
    const start = readyFor('quiet-bell')
    const taken = questTaken(village, start, 'quiet-bell')
    const again = talkTo(village, taken.save, 'Dov')

    // 2. Do one thing: answer, and then answer the other way
    const first = questAnswered(village, again.save, 'quiet-bell', 'tune')
    const second = questAnswered(village, first.save, 'quiet-bell', 'hush')

    // 3. Check: the page opens with the yes and again when you talk to him; the second answer does nothing and says nothing
    expect([taken.then, again.then]).toEqual([{ kind: 'quest', quest: 'quiet-bell' }, { kind: 'quest', quest: 'quiet-bell' }])
    expect(first.says).toEqual(questWords['quiet-bell']!.answers.tune!.says)
    expect(second).toEqual({ save: first.save, says: [] })
  })
})

describe('the line at the bottom', () => {
  it('comes to a side quest after every repair, and before a wander', () => {
    // 1. Set up: Kit’s gull to look at, with a repair in the notebook as well, and without
    const free = questTaken(village, readyFor('the-gull', { fitted: fitted(...village.parts.map(({ id }) => id).filter(id => id !== 'radio-knob')) }), 'the-gull').save
    const busy = { ...free, asked: ['radio-knob'] }

    // 2. Do one thing: ask what is next, and then ask to be shown the gull
    const [mending, watching] = [busy, { ...free, lastFitted: { Bex: free.day, Len: free.day } }].map(save => guide(village, save).words)
    const shown = wayOn(village, busy, { following: 'the-gull', isLed: false, here: null })

    // 3. Check: the repair first, unless you ask for the other
    expect(mending).toContain(partWords['radio-knob']!.thing)
    expect(watching).toBe('Watch the gull, by Kit’s chips')
    expect(shown).toEqual({ words: 'Watch the gull, by Kit’s chips', to: { room: 'harbour', thing: 'gull-at-work' } })
  })

  it('mentions a new one only when there is nothing better to do', () => {
    // 1. Set up: Kit after a word about the gull, with an order to print, and with nothing at all
    const free = readyFor('the-gull')
    const busy = { ...free, orders: [{ id: 'order-1', item: 'gate-handle', price: 7, note: 1 }] }

    // 2. Do one thing: ask what is next
    const next = [busy, free].map(save => guide(village, save).words)

    // 3. Check: the order first, and then Kit
    expect(next).toEqual(['1 order to print', 'Kit is after a word'])
  })

  it('takes one of its parts that cracked, after it was all over, for a repair like any other', () => {
    // 1. Set up: Sunita’s table, all done in PLA, and the foot cracked
    const save = readyFor('missing-knight', { asked: ['table-foot'], cracks: [], fitted: { ...quiet(9).fitted, 'table-foot': { day: 4, plastic: 'PLA', pieces: 1 } } })

    // 2. Do one thing: ask what is there to mend, and what is next
    const [repairs, next] = [repairsIn(village, save), guide(village, save)]

    // 3. Check: the table, straight away
    expect(repairs).toEqual(['table-foot'])
    expect(next).toEqual({ words: 'Measure the corner table, in The Chipped Mug', to: { room: 'cafe', thing: 'wobbly-table' } })
  })

  it('counts side quests by themselves, and never as something to mend', () => {
    // 1. Set up: one with a part in the notebook, and nothing else asked for
    const save = readyFor('hello', { asked: ['platform-letters'], quests: { 'hello': { step: 3, day: 22, answer: 'hello' }, 'owl-box': { step: 1, day: 21 } } })

    // 2. Do one thing: read the line, for somebody finding their own way
    const { words: line, to } = wayOn(village, save, { following: null, isLed: false, here: null })

    // 3. Check: two side quests, nothing to mend, and no footprints
    expect(line).toContain('2 side quests')
    expect(line).not.toContain('to mend')
    expect(to).toBeNull()
  })

  it('sends you to the shelf that is there, of the two it could have been', () => {
    // 1. Set up: Pat’s shelf, by the post office and by the gate
    const at = (answer: string) => readyFor('swap-shelf', { asked: ['shelf-brackets'], quests: { 'swap-shelf': { step: 3, day: 11, answer } } })

    // 2. Do one thing: ask the way to each
    const goals = ['post-office', 'gate'].map(answer => nextForQuest(village, at(answer), findQuest(village, 'swap-shelf')!).to)

    // 3. Check: one name each
    expect(goals).toEqual([{ room: 'street', thing: 'swap-shelf' }, { room: 'street', thing: 'swap-shelf-lane' }])
  })
})

describe('a year of saying yes to everybody', () => {
  it('never has more than two waiting, or two begun on one day, and gets through them all', () => {
    // 1. Set up: the day after the light, everything mended, and nothing in the village left to do
    const parts = fitted(...village.parts.map(({ id }) => id))
    let save = quiet(27, { fitted: { ...parts, 'lens-gear': { ...parts['lens-gear']!, day: 26 } } })
    const most: number[] = []
    const begun: number[] = []

    // 2. Do one thing: say yes to the first who asks each day, leave it three days, and then do it
    while (save.day < 27 + 84) {
      const waiting = list.filter(quest => stepOf(save, quest))
      most.push(waiting.length + questsOffered(village, save).length)
      for (const quest of waiting.filter(({ id }) => save.day >= save.quests[id]!.day + 3)) {
        const over = { step: quest.steps.length, day: save.quests[quest.id]!.day, answer: quest.answers![save.day % 2]! }
        save = { ...save, quests: { ...save.quests, [quest.id]: over }, asked: save.asked.filter(id => find(village, id).comesFrom !== 'quest') }
      }
      for (const { id } of questsOffered(village, save))
        save = questTaken(village, save, id).save
      begun.push(Object.values(save.quests).filter(({ day }) => day === save.day).length)
      save = sleep(village, { ...save, minute: 23 * 60, asked: save.asked.filter(id => find(village, id).comesFrom === 'quest') })
    }

    // 3. Check: two at most, one a day at most, and all 19 done before the year comes round
    expect(Math.max(...most)).toBe(2)
    expect(Math.max(...begun)).toBe(1)
    expect(list.filter(quest => !isOver(save, quest)).map(({ id }) => id)).toEqual([])
  })
})
