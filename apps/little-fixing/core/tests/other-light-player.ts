import type { BigDay, Goal, Line, Page, RoomId, Save } from '../src'
import { expect } from 'vitest'
import { answerCalled, askedDev, dayAndMonth, find, guide, isThere, letterRead, lettersOf, lightAnswered, measured, messageWaiting, messageWords, pageOver, playScene, press, rooms, sceneIn, scenes, sleep, starOf, unread, village, whereIs, whoIsIn } from '../src'
import { bigDayToDo, finishBigDay } from '../src/rules/big-day'
import { isOverForYou } from '../src/rules/big-day-prints'
import { setUpOf } from '../src/rules/big-day-set-ups'
import { bigDayOn } from '../src/rules/big-days'
import { MEETING_MERRIN } from '../src/rules/other-light'
import { finishSmallThing } from '../src/rules/small-things'
import { downTheLine, everywhere, fitted, kerbOver, plenty, questsOver, saveWith, yourHouse } from './save-with'

/** Somebody who has done everything else there is, and now plays The Other Light with nothing but A and the pages. */

const OF_THE_CHAPTER = ['another-light', 'answering', 'by-heart', MEETING_MERRIN]

/** The light went round on this day, everything there was is mended, and it is this many mornings later. */
export function afterTheLight(litOn: number, mornings: number, changes: Partial<Save> = {}): Save {
  const { seen = [], ...rest } = changes
  const mended = fitted(...village.parts.map(({ id }) => id), ...yourHouse, ...downTheLine)
  return saveWith({
    day: litOn + mornings,
    open: everywhere,
    hasTicket: true,
    place: 'garage',
    fitted: { ...mended, 'lens-gear': { ...mended['lens-gear']!, day: litOn } },
    seen: [...scenes.map(({ id }) => id).filter(id => !OF_THE_CHAPTER.includes(id)), ...seen],
    quests: questsOver,
    apart: kerbOver,
    spools: plenty,
    canCarry: 3,
    ...rest,
  })
}

export interface Told { save: Save, says: Line[], diary: string[] }

/** What they say back to each message: the first of the three, the second or the third. */
export type Answers = 0 | 1 | 2

const LONG_ENOUGH = 400

/**
 * Goes wherever the line at the bottom says until Merrin has been met, and to bed when there is nothing to do. A part is in
 * their hands as soon as they have measured it. `diary` says what happened, and on which day.
 */
export function playTheOtherLight(start: Save, answer: Answers = 0, isOver: (save: Save) => boolean = ({ seen }) => seen.includes(MEETING_MERRIN)): Told {
  const says: Line[] = []
  const diary: string[] = []
  let save = start
  let room: RoomId = 'bedroom'
  const note = (what: string) => diary.push(`${what}: ${dayAndMonth(save.day)}`)

  function page(then: Page) {
    if (then.kind === 'letters') {
      const [letter] = unread(save)
      note(letter!.id)
      save = letterRead(save, letter!.id).save
    }
    else if (then.kind === 'light') {
      const message = messageWaiting(save)!
      note(message.words)
      const { words } = messageWords[message.id].answers[answer]
      expect(answerCalled(message.id, words)).toBeDefined()
      const after = lightAnswered(village, askedDev(save, message.words).save, message.id, words)
      says.push(...after.says)
      save = after.save
    }
    else if (then.kind === 'measure') {
      save = measured(save, then.part).save
    }
    // Something small from January to March, which is on the way and nobody’s chapter.
    else if (then.kind === 'one-line' || then.kind === 'evening') {
      save = finishSmallThing(save)
    }
    else if (then.kind === 'finale') {
      note('Merrin')
      save = pageOver(save, then)
    }
  }

  function goTo(goal: Goal) {
    const place = 'who' in goal ? whereIs(village, save, goal.who)! : null
    room = place?.room ?? (goal as { room: RoomId }).room
    const scene = sceneIn(village, save, room)
    if (scene && whoIsIn(village, save, room).some(({ who }) => who === starOf(scene))) {
      const outcome = playScene(village, save, scene)
      if (outcome.then === undefined)
        note(scene.id)
      says.push(...outcome.says)
      save = outcome.save
      if (typeof outcome.then === 'object')
        page(outcome.then)
      return
    }
    const thing = 'thing' in goal ? rooms[room].things.find(({ id }) => id === goal.thing) : undefined
    expect('who' in goal || (thing && isThere(save, thing)), `${JSON.stringify(goal)} is there`).toBe(true)
    const asked = save.asked
    const outcome = press(village, save, 'who' in goal ? goal : { thing: thing! }, 0, whoIsIn(village, save, room))
    says.push(...outcome.says)
    save = outcome.save
    save.asked.filter(id => !asked.includes(id)).forEach(id => note(id))
    if (typeof outcome.then === 'object')
      page(outcome.then)
  }

  for (let turn = 0; !isOver(save); turn++) {
    expect(turn, `it gets somewhere: ${diary.at(-1)}, ${guide(village, save, null, room).words}`).toBeLessThan(LONG_ENOUGH)
    // Orders and parcels are somebody else’s story.
    save = { ...save, boxes: [], deliveries: [] }
    // A big day is gone to when it is on, and somebody else tests what happens there.
    const isStillToCome = (big: BigDay | null) => big !== null && save.minute < big.closes && !isOverForYou(save, big.id)
    if (bigDayToDo(save)) {
      save = beenToTheBigDay(save)
      continue
    }
    const toPrint = save.asked.find(id => save.measured.includes(id) && !save.carrying.some(({ part }) => part === id) && !save.shelf.some(({ part }) => part === id))
    if (toPrint) {
      save = { ...save, carrying: [...save.carrying, { part: toPrint, plastic: find(village, toPrint).plastic }] }
      continue
    }
    const { to } = guide(village, save, null, room)
    if (to && !('thing' in to && to.thing === 'bed')) {
      goTo(to)
      continue
    }
    room = 'bedroom'
    if (isStillToCome(bigDayOn(save.day))) {
      save = beenToTheBigDay(save)
      continue
    }
    save = sleep(village, { ...save, minute: Math.max(save.minute, 20 * 60) })
  }
  return { save, says, diary }
}

/** Today’s big day, done, and it went as well as it can. */
export function beenToTheBigDay(save: Save): Save {
  const { id, opens } = bigDayOn(save.day)!
  return finishBigDay(village, { ...save, minute: Math.max(save.minute, opens) }, id, { went: Object.keys(setUpOf(id)!.ends)[0]! })
}

/** Everything that can be read off the wheel in one message, letter by letter. */
export const readAll = (save: Save, words: string): Save => lettersOf(words).reduce((after, letter) => ({ ...after, flashes: { ...after.flashes, letters: after.flashes.letters + letter } }), save)
