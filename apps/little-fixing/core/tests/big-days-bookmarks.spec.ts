import type { Save } from '../src'
import { describe, expect, it } from 'vitest'
import { bigDayDone, bigDayLeft, bigDaySoFar, bigDayWords, clocksGame, eggGame, feteGame, LIST_WAS, listWords, marrowGame, pancakeGame, poppedWords, regattaGame, scenes, sleep, village, wakingGame } from '../src'
import { bigDayThingLabel, toTheBigDay } from '../src/play/big-days'
import { bigDays, firstDayOf } from '../src/rules/big-days'
import { everywhere, fitted, questsOver, saveWith } from './save-with'

/** Where somebody had got to in each game, in shorthand, so that the page can go on from there when the app has been shut. */

const mended = fitted(...village.parts.map(({ id }) => id))
/** The day itself, five minutes in, with everything open and nobody after anything else. */
function onTheDay(id: string, changes: Partial<Save> = {}): Save {
  const big = bigDays.find(one => one.id === id)!
  return saveWith({ day: firstDayOf(big), minute: big.opens + 5, open: everywhere, hasTicket: true, fitted: mended, seen: scenes.map(scene => scene.id), quests: questsOver, ...changes })
}
const NONSENSE = ['', ' ', 'hello', '-', ',', 'undefined undefined', 'wide', 'run', '9'.repeat(40)]

describe('a bookmark', () => {
  it('has the boat and the sails of the Regatta in it, and is the slip again for anything else', () => {
    // 1. Set up: a boat with two heats behind it
    const [boat, sails] = [{ hull: 'twin', weight: 'back' }, ['in', 'out']] as [regattaGame.Boat, regattaGame.SailSet[]]

    // 2. Do one thing: write it down and read it back, and read a few things that are nothing of the kind
    const back = regattaGame.fromBookmark(regattaGame.asBookmark(boat, sails))
    const others = [...NONSENSE, 'wide back', 'wide back up', 'wide back in in in in'].map(regattaGame.fromBookmark)

    // 3. Check: the same boat, the same sails, and otherwise nothing
    expect(back).toEqual({ boat, sails })
    expect(others.every(one => one === null)).toBe(true)
  })

  it('has your notebook in it at the Marrow Show, and the rosettes once they are down', () => {
    // 1. Set up: some of the numbers, one question mark, and three rosettes
    const notebook: marrowGame.Notebook = { done: [['length', 'middle', 'stalk'], ['length'], ['stalk'], [], ['middle', 'stalk'], []], marked: [0, 3] }

    // 2. Do one thing: write it down and read it back, with and without the rosettes, and read some nonsense
    const [without, withThem] = [[], [4, 0, 2]].map(rosettes => marrowGame.fromBookmark(marrowGame.asBookmark(notebook, rosettes)))
    const others = [...NONSENSE, 'gggggg-012', '000000-011', '000000-01', '000000-789'].map(marrowGame.fromBookmark)

    // 3. Check: every number, the question marks and the order of the rosettes, and otherwise an empty page
    expect(without).toEqual({ notebook, rosettes: [] })
    expect(withThem).toEqual({ notebook, rosettes: [4, 0, 2] })
    expect(others.every(one => one.rosettes.length === 0 && one.notebook.marked.length === 0 && one.notebook.done.length === 6 && one.notebook.done.flat().length === 0)).toBe(true)
  })

  it('has how each tree came out, and what came of each pancake', () => {
    // 1. Set up: two trees, and three flips
    const [trees, flips] = [['awake', 'lies-in'], ['clean', 'held', 'dropped']] as [wakingGame.Settled[], pancakeGame.Flip[]]

    // 2. Do one thing: write each down and read it back, and read some nonsense
    const [wood, race] = [wakingGame.fromBookmark(wakingGame.asBookmark(trees)), pancakeGame.fromBookmark(pancakeGame.asBookmark('walk', flips))]
    const others = [...NONSENSE, 'awake awake awake awake', 'awake asleep', 'hop ccc', 'walk cccccc'].flatMap(word => [wakingGame.fromBookmark(word).length > 0, pancakeGame.fromBookmark(word) !== null])

    // 3. Check: the same trees and the same flips, and otherwise a fresh start
    expect(wood).toEqual(trees)
    expect(race).toEqual({ pace: 'walk', flips })
    expect(others).not.toContain(true)
  })

  it('has every egg in it that is hidden, out of the box there is, and never one on top of another', () => {
    // 1. Set up: last year’s in the first place, two of this year’s, and a bookmark somebody has been at
    const [first, second, third] = eggGame.PLACES.map(({ id }) => id) as [string, string, string]
    const old = { place: first, kind: 'wood' } as const
    const hidden: eggGame.HiddenEgg[] = [{ place: second, kind: 'bright' }, { place: third, kind: 'silk' }]
    const meddled = [old, hidden[0]!, hidden[0]!, { place: first, kind: 'bright' }].map(({ place, kind }) => `${place} ${kind}`).join(',')

    // 2. Do one thing: read them back
    const back = [[hidden, old], [hidden, null]].map(([eggs, one]) => eggGame.fromBookmark('eggs-bright', eggGame.asBookmark(eggs as eggGame.HiddenEgg[], one as eggGame.HiddenEgg | null)))
    const [put, ...others] = [meddled, ...NONSENSE].map(word => eggGame.fromBookmark('eggs-bright', word))
    const tooMany = eggGame.fromBookmark('eggs-bright', eggGame.asBookmark(eggGame.PLACES.map(({ id }) => ({ place: id, kind: 'bright' })), null))

    // 3. Check: the same eggs, one to a place, no more than there are in the box, and otherwise none
    expect(back).toEqual([{ hidden, old }, { hidden, old: null }])
    expect(put).toEqual({ hidden: [hidden[0]], old })
    expect(tooMany.hidden).toHaveLength(eggGame.boxOf('eggs-bright').bright!)
    expect(others.every(one => one.hidden.length === 0 && one.old === null)).toBe(true)
  })
})

describe('last year’s egg', () => {
  it('stays where it is until this year’s three have all been past it, however often the app is shut', () => {
    // 1. Set up: a second April, with one out there from the first, and one of this year’s hidden
    const old = { place: eggGame.PLACES[0]!.id, kind: 'wood' } as const
    const before = onTheDay('egg-hunt')
    const april = { ...before, day: before.day + 84, bigDays: { 'egg-hunt': { year: 1, went: 'two', place: 7, answer: `${old.place} ${old.kind}` } } }
    const hidden: eggGame.HiddenEgg[] = [{ place: eggGame.PLACES[5]!.id, kind: 'bright' }]
    const how = eggGame.howItWent(eggGame.hunt(april, hidden, old))
    const hiding = bigDaySoFar(april, 'egg-hunt', how, { bookmark: eggGame.asBookmark(hidden, old) })
    const looked = bigDaySoFar(hiding, 'egg-hunt', how, { isOver: true })
    const done = bigDayDone(village, looked, 'egg-hunt', how).save

    // 2. Do one thing: look for the one that is out there, at each
    const out = [april, hiding, looked, done].map(eggGame.stillOut)

    // 3. Check: last year’s until they have looked, and then this year’s once it is over
    expect(out).toEqual([old, old, null, eggGame.hunt(april, hidden, old).left[0]])
  })
})

describe('what is said first', () => {
  it('is the list turning up, whichever way the Clocks come to an end', () => {
    // 1. Set up: all nine and the one down the line, with nothing left but to say so
    const every = [...clocksGame.CLOCKS.map(({ id }) => id), clocksGame.EXTRA.id]
    const start = onTheDay('clocks-forward')
    const nearly = every.slice(0, -1).reduce((save, id) => bigDaySoFar(save, 'clocks-forward', clocksGame.withOneOn(save, id)), start)
    const how = clocksGame.withOneOn(nearly, every.at(-1)!)
    const over = bigDaySoFar(nearly, 'clocks-forward', how, { isOver: true })

    // 2. Do one thing: end it by the button, and by B
    const [byTheButton, byB] = [bigDayDone(village, over, 'clocks-forward', how), bigDayLeft(village, over, 'clocks-forward')]

    // 3. Check: everybody comes out, then the list, and it is the same both ways
    expect(byTheButton.says.slice(0, 2).map(({ words }) => words)).toEqual([listWords.found, LIST_WAS[clocksGame.listTurnsUp(over)]])
    expect(byB).toEqual(byTheButton)
  })

  it('is the marrow that came to pieces, for somebody who shut the app before they heard', () => {
    // 1. Set up: a rosette on both of the ones that were helped, and the app shut
    const save = onTheDay('marrow-show')
    const show = marrowGame.showFor(save)
    const [one, two] = marrowGame.helpedIn(show) as [number, number]
    const rosettes = [one, marrowGame.rightOrder(show)[0]!, two]
    const notebook: marrowGame.Notebook = { done: show.map(() => []), marked: [] }
    const over = bigDaySoFar(save, 'marrow-show', marrowGame.howItWent(show, { rosettes, marked: [], isSaid: false }), { bookmark: marrowGame.asBookmark(notebook, rosettes), isOver: true })

    // 2. Do one thing: come to the end of it
    const { says } = bigDayLeft(village, over, 'marrow-show')

    // 3. Check: both of them go, in the order the rosettes went on, before anything else is said
    expect(says.slice(0, 2)).toEqual([one, two].map(at => poppedWords[show[at]!.helped!.how](show[at]!.who)))
  })
})

describe('the line at the bottom, at the Fete', () => {
  it('goes on to the next stall as you do each, and then to Mrs Lall', () => {
    // 1. Set up: none of the stalls done, one, two and all three
    const save = onTheDay('fete')
    const rosettes: feteGame.Rosettes[] = [{}, { bear: 'won' }, { bear: 'won', length: 'lost' }, { bear: 'won', length: 'lost', hoopla: 'won' }]
    const saves = rosettes.map(some => Object.keys(some).length === 0 ? save : bigDaySoFar(save, 'fete', feteGame.howItWent(some)))

    // 2. Do one thing: see where it sends you, and what A does at the bear
    const to = saves.map(at => toTheBigDay(village, at)!.to)
    const atTheBear = saves.slice(0, 2).map(at => bigDayThingLabel(at, 'fete', 'bear'))

    // 3. Check: a stall you have not been to every time, and the bear is only to look at once it has a name
    expect(to).toEqual([{ room: 'street', thing: 'fete-bear' }, { room: 'street', thing: 'fete-length' }, { room: 'street', thing: 'fete-hoopla' }, { who: 'Mrs Lall' }])
    expect(atTheBear).toEqual([bigDayWords.fete!.starts, 'Look at the bear'])
  })
})

describe('an ending half heard', () => {
  it('is over in the morning if you sleep on it, with what there was for it by the bed', () => {
    // 1. Set up: the Longest Night, with the first line of its ending said
    const save = bigDaySoFar(onTheDay('longest-night', { minute: 21 * 60 }), 'longest-night', { went: 'lit' }, { isOver: true })

    // 2. Do one thing: go to bed
    const morning = sleep(village, { ...save, minute: 23 * 60 })

    // 3. Check: it is still going until you wake, and it went the way it had gone
    expect(toTheBigDay(village, save)!.to).not.toHaveProperty('who', 'Len')
    expect(morning.bigDays['longest-night']?.went).toBe('lit')
  })
})
