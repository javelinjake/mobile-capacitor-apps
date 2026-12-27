import type { Save, Who } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { guide } from '../src/play/guide'
import { presentOn, presentsOut } from '../src/play/presents'
import { talkLabel, talkTo } from '../src/play/talk'
import { whatsOn } from '../src/play/whats-on'
import { sleep } from '../src/rules/day'
import { copyKey } from '../src/rules/finishes'
import { stallDay } from '../src/rules/haggling'
import { givePresent, hasHadTheirs, howItSuits, presentsGiven, putPresentBack, takeAsPresent, toGive, wishers, wishOf } from '../src/rules/presents'
import { decodeSave } from '../src/rules/save'
import { rewarded } from '../src/rules/sets'
import { village } from '../src/rules/village'
import { presentWords } from '../src/story/presents'
import { everywhere, fitted, questsOver, saveWith } from './save-with'

const everybody = Object.fromEntries(village.parts.map(({ who }) => [who, 9]))
/** An ordinary morning when nobody wants anything, with these in the box and every drawing on the page. */
const quiet = (changes: Partial<Save> = {}) => saveWith({ day: 32, minute: 10 * 60, open: everywhere, hasTicket: true, quests: questsOver, seen: ['first-morning'], fitted: fitted('gate-handle'), lastFitted: everybody, designs: village.designs.map(({ id }) => id), ...changes })
/** The very thing, as the box would call it. */
const theirs = (who: Who) => copyKey({ item: wishOf(village, who)!.design, finish: wishOf(village, who)!.in })
const under = (key: string, changes: Partial<Save> = {}) => takeAsPresent(village, quiet({ stock: { [key]: 1 }, ...changes }), key)
const giveAll = (save: Save, people: readonly Who[]) => people.reduce((now, who) => givePresent(village, takeAsPresent(village, { ...now, stock: { ...now.stock, [theirs(who)]: 1 } }, theirs(who)), who), save)

function reopened(raw: unknown) {
  const read = decodeSave(village, JSON.stringify(raw))
  if (!read.ok)
    throw new Error(read.detail)
  return read.value
}

describe('a present', () => {
  it('comes out of the box and goes under your arm, one at a time, and back again', () => {
    // 1. Set up: a bee and a toast rack in the box
    const save = quiet({ stock: { 'bee': 1, 'toast-rack': 1 } })

    // 2. Do one thing: take the bee, then the toast rack instead, and then put that back
    const bee = takeAsPresent(village, save, 'bee')
    const rack = takeAsPresent(village, bee, 'toast-rack')
    const neither = putPresentBack(rack)

    // 3. Check: never both, never lost, and nothing you are carrying to a job has moved
    expect([bee.giving.underArm, bee.stock]).toEqual(['bee', { 'toast-rack': 1 }])
    expect([rack.giving.underArm, rack.stock]).toEqual(['toast-rack', { bee: 1 }])
    expect([neither.giving.underArm, neither.stock]).toEqual([null, save.stock])
    expect(rack.carrying).toBe(save.carrying)
  })

  it('can only be one of your drawings, and only one you have', () => {
    // 1. Set up: a gate handle in the box, and no bee
    const save = quiet({ stock: { 'gate-handle': 1 } })

    // 2. Do one thing: try to take each
    const tried = ['gate-handle', 'bee'].map(key => takeAsPresent(village, save, key))

    // 3. Check: nothing happens, either time
    expect(tried.map(after => after === save)).toEqual([true, true])
  })

  it.each(wishers(village))('is theirs for good when it is the very thing: %s', (who) => {
    // 1. Set up: what they would love, in what they would love it in, under your arm
    const save = under(theirs(who))
    const label = talkLabel(village, save, who)

    // 2. Do one thing: talk to them
    const { save: after, says } = talkTo(village, save, who)

    // 3. Check: A said so first, they say what only they would say, and it stands in their place from now on
    expect(label).toMatch(new RegExp(`^Give ${who} the `))
    expect(says[0]).toEqual({ who, words: presentWords[who]!.love })
    expect([hasHadTheirs(after, who), after.giving.underArm]).toEqual([true, null])
    const [out] = presentsOut(village, after)
    expect([out!.who, out!.key]).toEqual([who, theirs(who)])
    expect(presentOn(village, after, out!.on)).toEqual([presentWords[who]!.stands.says])
    expect(presentOn(village, save, out!.on)).toEqual([])
  })

  it('comes straight back with a kind word when it is a wrong guess, and it is not offered twice', () => {
    // 1. Set up: a rubber chicken for Joyce, who would love a bee
    const save = under('rubber-chicken')

    // 2. Do one thing: give it to her, and look at what A would do next
    const { save: after, says } = talkTo(village, save, 'Joyce')
    const next = talkLabel(village, after, 'Joyce')

    // 3. Check: still under your arm, one line, nothing else about the save has changed, and next time A only says hello
    expect(howItSuits(village, 'Joyce', 'rubber-chicken')).toBe('not-theirs')
    expect(says).toHaveLength(1)
    expect(after.giving.underArm).toBe('rubber-chicken')
    expect({ ...after, giving: save.giving }).toEqual(save)
    expect(next).toBe('Talk to Joyce')
    expect(toGive(village, after, 'Mr Cole')).toBe('rubber-chicken')
  })

  it('is turned down in their own words, and never in the same ones twice on one walk round the village', () => {
    // 1. Set up: a rubber chicken, and everybody who would not love one
    const people = wishers(village).filter(who => who !== 'Mr Cole')
    let save = under('rubber-chicken')
    const walkRound = (key: string) => people.map((who) => {
      const { save: after, says } = talkTo(village, { ...save, giving: { ...save.giving, underArm: key } }, who)
      save = after
      return says[0]!.words
    })

    // 2. Do one thing: offer it to all of them, and then go round again with something else nobody there is after
    const [first, second] = [walkRound('rubber-chicken'), walkRound('a-thing-nobody-wants')]

    // 3. Check: nineteen different answers, each their own, and then never the same line from two people in a row
    expect(first).toEqual(people.map(who => presentWords[who]!.notMine))
    expect(new Set(first).size).toBe(people.length)
    expect(second!.filter((words, index) => words === second![index + 1])).toEqual([])
  })

  it('is nearly right in the wrong look, and they say what it should have been in', () => {
    // 1. Set up: a plain bee, for somebody who would like a shiny one
    const save = under('bee')

    // 2. Do one thing: give it to her, and come back with one in silk
    const plain = talkTo(village, save, 'Joyce')
    const silk = takeAsPresent(village, { ...plain.save, stock: { 'bee in silk': 1 } }, 'bee in silk')

    // 3. Check: told it is the look and not the bee, the notebook has it, and the silk one can still be given
    expect(plain.says[0]!.words).toMatch(/very thing.*shiny/)
    expect(plain.save.giving.heard).toEqual(['Joyce'])
    expect(hasHadTheirs(plain.save, 'Joyce')).toBe(false)
    expect(toGive(village, silk, 'Joyce')).toBe('bee in silk')
  })

  it('is let slip once, by somebody with nothing else to say, and only if you have a drawing to make it from', () => {
    // 1. Set up: a quiet morning with no big day near it and a page of drawings, and one with none
    const [withSome, withNone] = [quiet({ day: 48 }), quiet({ day: 48, designs: [] })]

    // 2. Do one thing: stop and talk to Joyce, twice, and once with nothing to print
    const first = talkTo(village, withSome, 'Joyce')
    const second = talkTo(village, first.save, 'Joyce')
    const never = talkTo(village, withNone, 'Joyce')

    // 3. Check: once, and it is kept for the notebook
    expect(first.says).toEqual([{ who: 'Joyce', words: presentWords.Joyce!.hint }])
    expect(first.save.giving.heard).toEqual(['Joyce'])
    expect(second.says).not.toEqual(first.says)
    expect(never.says).not.toEqual(first.says)
  })

  it('is never something the line at the bottom or the calendar tells you to do', () => {
    // 1. Set up: a bee under your arm that Joyce has let slip about, and the same morning without
    const save = under('bee in silk', { giving: { underArm: null, heard: ['Joyce'], tried: {} } })
    const without = quiet()

    // 2. Do one thing: read both
    const read = [save, without].map(at => [guide(village, at).words, whatsOn(village, at, at.day)])

    // 3. Check: not a word
    expect(read[0]).toEqual(read[1])
  })
})

describe('everybody’s thanks', () => {
  it('comes after five, ten, fifteen and all twenty, once each', () => {
    // 1. Set up: nobody has had anything yet
    const people = wishers(village)
    const counts = [4, 5, 9, 10, 14, 15, 19, 20]

    // 2. Do one thing: give the first so many of them what they would love
    const rewards = counts.map(count => giveAll(quiet(), people.slice(0, count)).rewards)

    // 3. Check: twenty people, and one thing more at each
    expect(people).toHaveLength(20)
    expect(rewards).toEqual([[], ['every-finish'], ['every-finish'], ['every-finish', 'bunting'], ['every-finish', 'bunting'], ['every-finish', 'bunting', 'thank-you-shelf'], ['every-finish', 'bunting', 'thank-you-shelf'], ['every-finish', 'bunting', 'thank-you-shelf', 'everybody']])
  })

  it('puts a spool of every finish on the shelf with the fifth', () => {
    // 1. Set up: four given, and nothing in any finish
    const save = giveAll(quiet(), wishers(village).slice(0, 4))

    // 2. Do one thing: give the fifth
    const after = giveAll(save, wishers(village).slice(4, 5))

    // 3. Check: there is some of all four, beach as well, and there was none before
    expect(Object.values(save.finishes)).toEqual([0, 0, 0, 0])
    expect(Object.values(after.finishes).every(prints => prints > 0)).toBe(true)
  })

  it('has one more person stop at the stall, once there is bunting on it', () => {
    // 1. Set up: thirty Saturdays with plenty in the box, with the bunting and without
    const saturdays = Array.from({ length: 30 }, (_, week) => quiet({ day: 20 + week * 7, minute: 18 * 60, fitted: fitted('stall-pegs'), stock: { 'dragon-eggs': 40 } }))

    // 2. Do one thing: count who stops
    const talking = (save: Save) => stallDay(village, save).talkers.length
    const more = saturdays.map(save => talking({ ...save, rewards: ['bunting'] }) - talking(save))

    // 3. Check: one more, or as many as there are things for
    expect(Math.max(...more)).toBe(1)
    expect(Math.min(...more)).toBeGreaterThanOrEqual(0)
  })

  it.each([['much-rattling', 'rocking-horse', 'Olwen'], ['nether-creak', 'counting-frog', 'Dov'], ['great-wobbling', 'fold-up-boat', 'Kit']] as const)('can be the drawing that finishing %s gives you: a %s, for %s', (id, drawing, who) => {
    // 1. Set up: that village with everything in but one small thing, and no drawings at all
    const theirsToMend = village.extras.filter(({ set }) => set === id).map(part => part.id)
    const before = quiet({ designs: [], fitted: fitted(...village.parts.map(part => part.id), ...theirsToMend.slice(1)) })

    // 2. Do one thing: finish it, and give somebody at home the first one you print
    const after = rewarded(village, { ...before, fitted: { ...before.fitted, ...fitted(theirsToMend[0]!) } })
    const given = givePresent(village, takeAsPresent(village, { ...after, stock: { [theirs(who)]: 1 } }, theirs(who)), who)

    // 3. Check: nothing until then, and after it the drawing, and the very person who had been after one
    expect([rewarded(village, before).designs, after.designs]).toEqual([[], [drawing]])
    expect(hasHadTheirs(given, who)).toBe(true)
  })

  it('is still under your arm in the morning', () => {
    // 1. Set up: a silk bee under your arm at bedtime
    const before = under('bee in silk', { minute: 21 * 60 })

    // 2. Do one thing: go to sleep
    const after = sleep(village, before)

    // 3. Check: it is the next day, and you have still got it
    expect(after.day).toBe(before.day + 1)
    expect(after.giving.underArm).toBe('bee in silk')
  })

  it('is kept in the save, and an older save starts with nothing given', () => {
    // 1. Set up: three given and one under your arm, and a save from before any of this
    const three = takeAsPresent(village, { ...giveAll(quiet(), wishers(village).slice(0, 3)), stock: { bee: 1 } }, 'bee')
    const { presents: _, giving: __, ...older } = quiet()

    // 2. Do one thing: close the game and open it again
    const [again, old] = [three, older].map(reopened)

    // 3. Check: just as it was, and the old one can start giving
    expect([again!.presents, again!.giving]).toEqual([three.presents, three.giving])
    expect(presentsGiven(old!)).toBe(0)
    expect(old!.giving).toEqual({ underArm: null, heard: [], tried: {} })
  })
})
