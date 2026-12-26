import type { Print, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { answerTo, find, findQuest, fitMistakes, hasAHook, isNeatJob, isOver, lookOf, mistakeWords, partWords, press, questWords, rooms, stepOf, stepsDone, village, whatShows } from '../src'
import { readyFor } from './quest-player'

/** Side quests and the bench together: what happens to a favour when the thing you made for it did not come out right. */

const { list } = village.quests
const made = list.flatMap(quest => quest.steps.flatMap((step, index) => step.kind === 'make' ? [{ quest, part: find(village, step.part), index }] : []))
const words = (says: { words: string }[]) => says.map(line => line.words)

/** With this part in your hands, on its quest, and everything before it done. */
function holding(id: string, print: Partial<Print> = {}, answer?: string): Save {
  const { quest, part, index } = made.find(one => one.quest.id === id)!
  const hasChosen = quest.steps.slice(0, index).some(({ kind }) => kind === 'choose')
  const said = { step: index, day: 1, ...hasChosen ? { answer: answer ?? quest.answers![0] } : {} }
  return readyFor(id, { asked: [part.id], measured: [part.id], carrying: [{ part: part.id, plastic: part.plastic, ...print }], quests: { [id]: said } })
}
function thingFor(id: string, save: Save) {
  const { quest, part } = made.find(one => one.quest.id === id)!
  const places = quest.things.filter(thing => thing.part === part.id).map(({ id: name, room }) => rooms[room as 'cafe'].things.find(thing => thing.id === name)!)
  return places.find(({ when }) => when!(save))!
}
const fitIt = (id: string, save: Save, roll = 0) => press(village, save, { thing: thingFor(id, save) }, roll)
const lookAt = (id: string, save: Save) => words(press(village, save, { thing: thingFor(id, save) }, 0).says)

describe('a side quest, when the thing you made did not come out right', () => {
  it('goes on just the same, whatever went wrong', () => {
    // 1. Set up: every part a quest has you make, in the wrong plastic, and with each mistake its fit can have
    const tries = made.flatMap(({ quest, part }) => [
      { id: quest.id, print: { plastic: village.plastics.find(({ id }) => id !== part.plastic)!.id } },
      ...(part.fit ? fitMistakes(part.fit) : []).map(mistake => ({ id: quest.id, print: { skills: ['fit' as const], mistake } })),
    ])

    // 2. Do one thing: fit each, beside one that is just right
    const steps = tries.map(({ id, print }) => [holding(id, print), holding(id)].map(save => stepsDone(fitIt(id, save).save, id)))

    // 3. Check: as far on as if nothing were wrong, every time
    expect(tries.length).toBeGreaterThan(20)
    expect(steps.filter(([wrong, right]) => wrong !== right)).toEqual([])
  })

  it('pays the same and gives the same, and you hear the end of it', () => {
    // 1. Set up: Fitz’s callipers, too tight, and just right
    const saves = [holding('fairs-fair', { skills: ['fit'], mistake: 'too-tight' }), holding('fairs-fair')]

    // 2. Do one thing: fit them
    const [tight, right] = saves.map(save => fitIt('fairs-fair', save)) as [ReturnType<typeof fitIt>, ReturnType<typeof fitIt>]

    // 3. Check: the same money and the same drawing, and the one line more is the squeak
    expect([tight.save.cash, tight.save.designs]).toEqual([right.save.cash, right.save.designs])
    expect(isOver(tight.save, findQuest(village, 'fairs-fair')!)).toBe(true)
    expect(words(tight.says).filter(line => !words(right.says).includes(line))).toEqual([mistakeWords['marrow-callipers']!['too-tight']])
  })

  it('shows it for good, after what you chose, and as a line of its own so that it can be heard', () => {
    // 1. Set up: those callipers fitted too loose, for a table that was to be an inch too kind
    const { save } = fitIt('fairs-fair', holding('fairs-fair', { skills: ['fit'], mistake: 'too-loose' }, 'inch'))

    // 2. Do one thing: look at them
    const seen = lookAt('fairs-fair', save)

    // 3. Check: the answer you gave, and then the rattle, word for word what the sound goes by
    expect(answerTo(save, 'fairs-fair')).toBe('inch')
    expect(seen).toEqual([questWords['fairs-fair']!.answers.inch!.after, lookOf(village, save, 'marrow-callipers')])
  })

  it('droops from the next morning in the wrong plastic, like anything else', () => {
    // 1. Set up: Kit’s bird in PLA, on the day it goes up
    const { save } = fitIt('the-gull', holding('the-gull', { plastic: 'PLA' }), 0.999)

    // 2. Do one thing: look at it that day, and the next
    const [today, tomorrow] = [save, { ...save, day: save.day + 1 }].map(now => lookAt('the-gull', now))

    // 3. Check: nothing to see, and then the droop
    const { after } = questWords['the-gull']!.answers.owl!
    expect(today).toEqual([after])
    expect(tomorrow).toEqual([after, mistakeWords['decoy-bird']!.droops])
  })

  it('has nothing to show once the thing has gone off with somebody', () => {
    // 1. Set up: Mags’s bottle with a loose stopper, sent out to sea, and kept on the boat. And Tomasz’s watch, on his wrist
    const over = (id: string, part: string, answer: string, mistake: 'too-loose' | 'too-tight') => readyFor(id, {
      quests: { [id]: { step: findQuest(village, id)!.steps.length, day: 1, answer } },
      fitted: { ...readyFor(id).fitted, [part]: { day: 2, plastic: find(village, part).plastic, pieces: 1, mistake } },
    })
    const saves = [over('the-bottle', 'bottle-stopper', 'send', 'too-loose'), over('the-bottle', 'bottle-stopper', 'keep', 'too-loose'), over('five-minutes', 'watch-buckle', 'early', 'too-tight')]

    // 2. Do one thing: see what there is to draw on each
    const shows = saves.map((save, index) => whatShows(village, save, index < 2 ? 'bottle-stopper' : 'watch-buckle'))

    // 3. Check: only the bottle that stayed can rattle. An empty bollard has nothing to rattle with
    expect(shows).toEqual([null, 'too-loose', null])
  })

  it('looks as broken as it did to begin with once it has given way, and mending it changes nothing you chose', () => {
    // 1. Set up: Sunita’s feet, all four, in PLA, and cracked
    const save = readyFor('wobbly-table', {
      asked: ['table-foot'],
      quests: { 'wobbly-table': { step: 4, day: 1, answer: 'tall' } },
      fitted: { ...readyFor('wobbly-table').fitted, 'table-foot': { day: 2, plastic: 'PLA', pieces: 1 } },
      measured: ['table-foot'],
      carrying: [{ part: 'table-foot', plastic: 'TPU' }],
    })

    // 2. Do one thing: see what shows, and put a good one on
    const before = whatShows(village, save, 'table-foot')
    const after = fitIt('wobbly-table', save).save

    // 3. Check: no droop on something that has come off, and then the tallest table in the room again
    expect(before).toBeNull()
    expect(lookAt('wobbly-table', after)).toEqual([questWords['wobbly-table']!.answers.tall!.after])
  })
})

describe('a side quest, done neatly', () => {
  it('has whoever asked saying so, and says nothing about a hook, because it has not got one', () => {
    // 1. Set up: Ines’s rings, done neatly, by somebody who has never had a brass hook, and the hatch catch the same way
    const neat = { skills: ['fit' as const], isNeat: true as const }
    const rings = holding('guest-book', neat)
    const catches = { ...rings, asked: ['hatch-catch'], measured: ['hatch-catch'], carrying: [{ part: 'hatch-catch', plastic: find(village, 'hatch-catch').plastic, ...neat }], fitted: Object.fromEntries(Object.entries(rings.fitted).filter(([id]) => id !== 'hatch-catch')) }
    const hatch = Object.values(rooms).flatMap(({ things }) => things).find(({ use }) => use.kind === 'part' && use.part === 'hatch-catch')!

    // 2. Do one thing: fit each
    const [ringsIn, catchIn] = [fitIt('guest-book', rings), press(village, catches, { thing: hatch }, 0)]

    // 3. Check: Ines is pleased, it is brass in every way but the hook, and only the catch says what a brass hook is
    const saysHook = (says: { words: string }[]) => words(says).some(line => line.includes('hook'))
    expect(ringsIn.says.some(({ who }) => who === 'Ines')).toBe(true)
    expect([isNeatJob(village, ringsIn.save, 'book-rings'), hasAHook(village, 'book-rings'), hasAHook(village, 'hatch-catch')]).toEqual([true, false, true])
    expect([saysHook(ringsIn.says), saysHook(catchIn.says)]).toEqual([false, true])
  })
})

describe('the words for a quest’s part', () => {
  it('are true whichever answer you gave: none of them says what only one of the two would have', () => {
    // 1. Set up: what each answer is called on its buttons, where that is a word you could look for
    const onlyOne = list.flatMap(({ id, steps, answers }) => steps.flatMap(step => step.kind === 'make' ? answers!.map(answer => ({ part: step.part, called: questWords[id]!.answers[answer]!.called })) : []))

    // 2. Do one thing: look for that in every line about what is wrong
    const wrong = onlyOne.filter(({ part, called }) => called && called !== partWords[part]!.thing && !onlyOne.every(other => other.part !== part || other.called === called) && Object.values(mistakeWords[part]!).some(line => line.includes(called)))

    // 3. Check: none
    expect(wrong).toEqual([])
  })

  it('come to something at every step: nobody is ever left at a step with nothing wrong and nothing to do', () => {
    // 1. Set up: every quest, straight after its part went in badly
    const saves = made.map(({ quest, part }) => fitIt(quest.id, holding(quest.id, { plastic: village.plastics.find(({ id }) => id !== part.plastic)!.id })).save)

    // 2. Do one thing: see where each has got to
    const at = saves.map((save, index) => isOver(save, made[index]!.quest) || stepOf(save, made[index]!.quest)?.kind)

    // 3. Check: over, or on to a talk with somebody
    expect(at.filter(where => where !== true && where !== 'choose' && where !== 'give')).toEqual([])
  })
})
