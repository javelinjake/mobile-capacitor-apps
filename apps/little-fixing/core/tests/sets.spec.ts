import type { MapSet, SetName } from '../src/rules/sets'
import type { PlasticId, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { sceneWith } from '../src/play/scenes'
import { AWAY_JOBS } from '../src/rules/away'
import { sleep } from '../src/rules/day'
import { everyPart, find } from '../src/rules/items'
import { fit } from '../src/rules/jobs'
import { fillForMe } from '../src/rules/plates'
import { plateSize } from '../src/rules/printers'
import { finishMaking } from '../src/rules/quests'
import { houseSteps, isPutRight, isQuestPutRight, placeSets, questsIn, repairsOf, rewarded, setOf, tallyOf } from '../src/rules/sets'
import { village } from '../src/rules/village'
import { villages } from '../src/rules/villages'
import { scenes } from '../src/story/scenes'
import { afterwards, boxOf, everywhere, fitted, printers, saveWith } from './save-with'

const PLACES = placeSets.map(({ id }) => id)
const HOUSE = repairsOf(village, 'home').map(({ id }) => id)
/** What a set’s side quests have you make. */
const makes = (set: SetName) => questsIn(village, set).flatMap(({ steps }) => steps.flatMap(step => step.kind === 'make' ? [step.part] : []))

/** Everything in one place done long ago, but these. */
function placeDone(set: SetName, ...unmended: string[]): Partial<Save> {
  const parts = [...repairsOf(village, set).map(({ id }) => id), ...makes(set)].filter(id => !unmended.includes(id))
  const quests = questsIn(village, set).map(({ id, steps, answers }) => [id, { step: steps.length, day: 1, answer: answers![0] }])
  return { day: 60, open: everywhere, hasTicket: true, fitted: fitted(...parts), quests: Object.fromEntries(quests) }
}
/** In your notebook, in your hand, and made of this. */
const holding = (part: string, plastic = everyPart(village).find(({ id }) => id === part)!.plastic) => ({ asked: [part], measured: [part], carrying: [{ part, plastic }] })

describe('what is in a set', () => {
  it('is every one of the 60 repairs and every side quest, each in exactly one', () => {
    // 1. Set up: your house and the seven places
    const sets: SetName[] = ['home', ...PLACES]

    // 2. Do one thing: list all of them, one after another
    const repairs = sets.flatMap(set => repairsOf(village, set).map(({ id }) => id))
    const quests = sets.flatMap(set => questsIn(village, set).map(({ id }) => id))

    // 3. Check: the 60, the eight more in your house and the side quests, once each, and nothing from down the line
    expect(repairs.toSorted()).toEqual([...village.parts, ...village.extras.filter(({ set }) => set === 'house')].map(({ id }) => id).toSorted())
    expect(quests.toSorted()).toEqual(village.quests.list.map(({ id }) => id).toSorted())
    expect(HOUSE).toHaveLength(12)
  })

  it('has a side quest in it because of where the work is, and not because it is on a list', () => {
    // 1. Set up: the gull in the harbour, as it is, and the same gull with its decoy to go up in the allotments
    const moved = { ...village, extras: village.extras.map(part => part.id === 'decoy-bird' ? { ...part, area: 'allotments' as const } : part) }

    // 2. Do one thing: look for it in both places, before and after
    const where = [village, moved].map(one => PLACES.filter(set => questsIn(one, set).some(({ id }) => id === 'the-gull')))

    // 3. Check: it goes where the work goes, and is only ever in the one place
    expect(where).toEqual([['harbour'], ['allotments']])
  })

  it('is everything there is to make for anybody, wherever they live, in one place or one chapter, and one only', () => {
    // 1. Set up: your house, the seven places and every village down the line. What a chapter after the ending asks for is never counted against a place you had finished
    const sets: MapSet[] = ['home', ...PLACES, ...villages.map(({ id }) => id)]

    // 2. Do one thing: list all there is to put right in each, and everything its side quests have you make
    const all = sets.flatMap(set => [...repairsOf(village, set).map(({ id }) => id), ...questsIn(village, set).flatMap(({ steps }) => steps.flatMap(step => step.kind === 'make' ? [step.part] : []))])

    // 3. Check: every part in the game, once each, with the chapter’s and what comes in a letter, and every part of the map with a page to be on
    expect([...all, ...afterwards, ...AWAY_JOBS].toSorted()).toEqual(everyPart(village).map(({ id }) => id).toSorted())
    expect(everyPart(village).filter(({ area }) => !sets.includes(setOf(area)))).toEqual([])
  })

  it('does not count anything that has drooped or cracked until it is put right', () => {
    // 1. Set up: the works finished, with the urn tap fitted in PLA, then cracked and off again, and then in what it should be
    const done = saveWith(placeDone('works'))
    const { 'canteen-urn-tap': tap, ...others } = done.fitted
    const saves = [{ ...done, fitted: { ...others, 'canteen-urn-tap': { ...tap!, plastic: 'PLA' as const } } }, { ...done, fitted: others }, done]

    // 2. Do one thing: count what is done in each
    const counts = saves.map(save => tallyOf(village, save, 'works'))

    // 3. Check: one short, one short, and all of it
    const { of } = counts[2]!
    expect(counts).toEqual([{ done: of - 1, of }, { done: of - 1, of }, { done: of, of }])
  })

  it('does not count the lens gear while one piece out of the eight is in the wrong plastic', () => {
    // 1. Set up: all eight in and the last one right, with an earlier one in PLA: before it cracks, after it cracks, and with it done again
    const done = saveWith(placeDone('hill'))
    const saves = [{ ...done, cracks: [{ part: 'lens-gear', day: 9, since: 1 }] }, { ...done, asked: ['lens-gear'] }, done]

    // 2. Do one thing: ask whether it is put right in each
    const right = saves.map(save => isPutRight(village, save, 'lens-gear'))

    // 3. Check: only once there is nothing wrong with any of them
    expect(right).toEqual([false, false, true])
  })

  it('counts a side quest when it is over, and what you made for it is still sound', () => {
    // 1. Set up: the allotments all done, one side quest there a step short, and one whose part went in in the wrong plastic
    const done = saveWith(placeDone('allotments'))
    const [first] = questsIn(village, 'allotments')
    const [made] = makes('allotments')
    const short = { ...done, quests: { ...done.quests, [first!.id]: { step: first!.steps.length - 1, day: 1 } } }
    const wrong = { ...done, fitted: { ...done.fitted, [made!]: { ...done.fitted[made!]!, plastic: done.fitted[made!]!.plastic === 'PLA' ? 'TPU' as const : 'PLA' as const } } }

    // 2. Do one thing: count what is done in each
    const missing = [done, short, wrong].map((save) => {
      const { done: count, of } = tallyOf(village, save, 'allotments')
      return of - count
    })

    // 3. Check: none missing, and one each
    expect(missing).toEqual([0, 1, 1])
  })
})

describe('a side quest whose thing has gone off with somebody', () => {
  it('counts, whatever it was made of, because there is nowhere left to put another', () => {
    // 1. Set up: the harbour done, with the stopper in the wrong plastic: once kept on the boat, and once sent on its way
    const quest = village.quests.list.find(({ takenAwayBy = [] }) => takenAwayBy.length > 0)!
    const { part } = quest.steps.find(step => step.kind === 'make')!
    const [set] = PLACES.filter(id => questsIn(village, id).includes(quest))
    const done = saveWith(placeDone(set!))
    const wrong = { ...done.fitted, [part]: { ...done.fitted[part]!, plastic: 'PLA' as const } }
    const answers = [quest.answers!.find(answer => !quest.takenAwayBy!.includes(answer))!, quest.takenAwayBy![0]!]

    // 2. Do one thing: ask whether it counts
    const counts = answers.map(answer => isQuestPutRight(village, { ...done, fitted: wrong, quests: { ...done.quests, [quest.id]: { ...done.quests[quest.id]!, answer } } }, quest))

    // 3. Check: not while it is there to be put right, and yes once it is not
    expect(find(village, part).plastic).not.toBe('PLA')
    expect(counts).toEqual([false, true])
  })
})

describe('what a place gives you', () => {
  it.each(placeSets)('comes the moment the last thing in $id goes in, and not one before', ({ id, reward }) => {
    // 1. Set up: all of it done but the last repair, which is in your hand
    const last = repairsOf(village, id).at(-1)!
    const save = saveWith({ ...placeDone(id, last.id), ...holding(last.id) })
    const almost = { ...save, fitted: { ...save.fitted, ...last.pieces ? { [last.id]: { day: 1, plastic: last.plastic, pieces: last.pieces - 1 } } : {} } }

    // 2. Do one thing: fit it
    const after = fit(village, almost, last.id, 0)

    // 3. Check: nothing before, and then that one thing
    expect(rewarded(village, almost)).toBe(almost)
    expect(after.rewards).toEqual([reward])
  })

  it('waits for the side quests of a place as well', () => {
    // 1. Set up: every repair in the harbour done, and every side quest there but the last step of one that has you make something
    const quest = questsIn(village, 'harbour').find(({ steps }) => steps.at(-1)!.kind === 'make')!
    const step = quest.steps.at(-1)!
    const part = step.kind === 'make' ? step.part : ''
    const done = saveWith(placeDone('harbour', part))
    const save = { ...done, ...holding(part), quests: { ...done.quests, [quest.id]: { ...done.quests[quest.id]!, step: quest.steps.length - 1 } } }

    // 2. Do one thing: fit what it wants
    const after = finishMaking(village, fit(village, save, part, 0), part)

    // 3. Check: nothing until then
    expect([rewarded(village, save).rewards, after.rewards]).toEqual([[], ['harbour']])
  })

  it('is a plate six squares across in every small printer, from the minute the works is finished', () => {
    // 1. Set up: the works with only the urn tap left, which is in your hand, and a box of six dragon eggs
    const save = saveWith({ ...placeDone('works', 'canteen-urn-tap'), ...holding('canteen-urn-tap'), printers: printers(2) })
    const box = boxOf('box-1', Array.from({ length: 6 }, () => 'dragon-eggs'))

    // 2. Do one thing: fit it, and look at a printer and the box before and after
    const [before, after] = [save, fit(village, save, 'canteen-urn-tap', 0)].map(one => [plateSize(village, one, 'small'), fillForMe(village, one, box, 'small').length])

    // 3. Check: five squares and three plates, and then six squares and only one
    expect([before, after]).toEqual([[5, 3], [6, 1]])
  })

  it('is given once ever, whatever cracks afterwards and is mended again', () => {
    // 1. Set up: the works finished and thanked for, and the urn tap in your hand again after the first one gave way
    const save = saveWith({ ...placeDone('works', 'canteen-urn-tap'), rewards: ['big-plate'], ...holding('canteen-urn-tap') })

    // 2. Do one thing: fit it again, and sleep
    const after = sleep(village, { ...fit(village, save, 'canteen-urn-tap', 0), minute: 21 * 60 })

    // 3. Check: still only the one
    expect(after.rewards).toEqual(['big-plate'])
  })

  it('is given once in whatever order you do things, with half of it in the wrong plastic, and all of it a minute before midnight', () => {
    // 1. Set up: your house and the works in four muddled orders, with every other thing made of the wrong plastic at first
    const all = [...HOUSE, ...repairsOf(village, 'works').map(({ id }) => id)]
    const orders = [3, 5, 7, 11].map(stride => all.map((_, index) => all[index * stride % all.length]!))
    const put = (save: Save, part: string, plastic?: PlasticId) => {
      const { pieces = 1 } = find(village, part)
      const missing = Array.from({ length: Math.max(1, pieces - (save.fitted[part]?.pieces ?? 0)) })
      const after = missing.reduce<Save>(now => fit(village, { ...now, ...holding(part, plastic) }, part, 0), { ...save, minute: 24 * 60 - 1 })
      return sleep(village, after)
    }

    // 2. Do one thing: put them all in, a night after each, and then put right whatever was wrong
    const years = orders.map((order) => {
      const muddled = order.reduce((save, part, index) => put(save, part, index % 2 ? 'PLA' : undefined), saveWith({ open: everywhere, hasTicket: true }))
      return [muddled, order.filter(part => !isPutRight(village, muddled, part)).reduce((save, part) => put(save, part), muddled)]
    })

    // 3. Check: not everything the first time through, and then each of the four, and never one of them twice
    expect(years.filter(([muddled]) => muddled!.rewards.length === 4)).toEqual([])
    expect(years.map(([, done]) => done!.rewards.toSorted())).toEqual(orders.map(() => ['airing-cupboard', 'big-plate', 'home-shelf', 'housewarming']))
  })

  it('is told to you where it makes sense: Pat beside her window, and Tomasz beside the belt', () => {
    // 1. Set up: a Tuesday with both of them to talk to, early and late
    const save = saveWith({ ...placeDone('street'), day: 58, rewards: ['pats-window', 'big-plate'] })
    const hours = [8, 10, 16, 17, 19]

    // 2. Do one thing: see when each has it to say
    const says = (who: 'Pat' | 'Tomasz', id: string) => hours.filter(hour => sceneWith(village, { ...save, minute: hour * 60, seen: scenes.map(scene => scene.id).filter(seen => seen !== id) }, who)?.id === id)

    // 3. Check: Pat until she goes up to the greenhouse, and Tomasz while he is at work
    expect(says('Pat', 'reward-pats-window')).toEqual([8, 10, 16])
    expect(says('Tomasz', 'reward-big-plate')).toEqual([10, 16, 17])
  })

  it('comes the next morning to somebody who had finished before there was anything to be had for it', () => {
    // 1. Set up: an old save, with the station all done and nothing given
    const save = saveWith({ ...placeDone('station'), minute: 21 * 60 })

    // 2. Do one thing: go to bed
    const morning = sleep(village, save)

    // 3. Check: not last night, and there when you wake up
    expect([save.rewards, morning.rewards]).toEqual([[], ['window-seat']])
  })
})

describe('what your own house gives you', () => {
  it('is something at four, at eight and at twelve, whichever four they are', () => {
    // 1. Set up: the twelve things that go wrong in it, in the order of the pegboard and the other way about
    const orders = [HOUSE, HOUSE.toReversed()]

    // 2. Do one thing: do them one at a time, both ways
    const given = orders.map(order => order.map((_, index) => rewarded(village, saveWith({ day: 60, fitted: fitted(...order.slice(0, index + 1)) })).rewards.length))

    // 3. Check: the same three either way
    const steps = [0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3]
    expect(given).toEqual([steps, steps])
    expect(houseSteps.map(({ done }) => done)).toEqual([4, 8, 12])
  })
})
