import type { DayName } from './calendar'
import type { Answer, FinishId, Save, Village, VillageId } from './types'
import { bigDayOn } from './big-days'
import { dayName, isSaturday } from './calendar'
import { createDice } from './dice'
import { copyKey, copySells, readCopy } from './finishes'
import { hasPierStall, runPrinters } from './printing'
import { stallSells } from './rewards'
import { bank } from './takings'
import { rules } from './village'
import { rideTakes, stallsDownTheLine } from './villages'

/**
 * Saturday evening on the pier: some of what is in the box sells by itself, and three or four people stop to talk. The
 * evening is drawn once, with `stallDay`, and handed back to `closeStall` with the answers, so what is sold is exactly
 * what the player was shown. A stall down the line is the same again, on a day and at hours of its own.
 */

export const STALL_OPENS = rules.stall.opens
export const STALL_CLOSES = rules.stall.closes

/** Somebody who has picked something up and wants a word about it. */
export interface Talker {
  /** 0 to 3: the order they come in, and where their answer goes in `closeStall`. */
  index: number
  item: string
  finish?: FinishId
  isLumpy?: true
  /** What the ticket says. */
  price: number
  /** The most they will pay, in pounds and pence. Never for the player to see. */
  limit: number
  /** Which of the story's customers this is: a roll, for whoever writes them to take the remainder of. */
  roll: number
}

export interface StallDay {
  talkers: Talker[]
  /** The rest, which sell at the ticket price without a word. As the box has them: `readCopy` for the finish. */
  quietly: string[]
}

export interface Sale {
  bought: boolean
  /** Pounds. Nothing when they put it back. */
  paid: number
}

/** Where one of your stalls is today, and when. Every one of them has a day to itself, so there is never more than one. */
export interface Pitch {
  area: 'pier' | VillageId
  opens: number
  closes: number
}

/** Nobody can be at the Lantern Walk and at the stall. On a Saturday with a big day in the evening, the stall is out early. */
export function isStallEarly(day: number): boolean {
  const big = bigDayOn(day)
  return isSaturday(day) && big !== null && big.opens < STALL_CLOSES && big.closes > STALL_OPENS
}

export function pitchToday(save: Save): Pitch | null {
  if (hasPierStall(save) && isSaturday(save.day))
    return { area: 'pier', ...(isStallEarly(save.day) ? rules.stall.early : { opens: STALL_OPENS, closes: STALL_CLOSES }) }
  return stallsDownTheLine(save).find(({ day }) => day === dayName(save.day)) ?? null
}

/** The one that is open this minute: once a day at most, and not again once it has been. */
export function openPitch(save: Save): Pitch | null {
  const pitch = pitchToday(save)
  return pitch && save.lastStall !== save.day && save.minute >= pitch.opens && save.minute < pitch.closes ? pitch : null
}

/**
 * There is one today, now or later on, and something to put on it: in the box, or on a printer and done in time. From your
 * own bed, so one down the line has an hour on the railcar to come off it.
 */
export function hasStallToCome(village: Village, save: Save): boolean {
  const pitch = pitchToday(save)
  if (!pitch || save.lastStall === save.day)
    return false
  const left = pitch.closes - save.minute - (pitch.area === 'pier' ? 0 : rideTakes(save))
  return left > 0 && Object.keys(runPrinters(village, save, left).stock).length > 0
}

/** What day your next stall is, for whatever you are printing to put on it: today, as long as there is some of it left. */
export function nextStallDay(save: Save): DayName | null {
  for (let day = save.day; day < save.day + 7; day++) {
    const pitch = pitchToday({ ...save, day })
    const isOver = day === save.day && pitch !== null && (save.lastStall === day || save.minute >= pitch.closes)
    if (pitch && !isOver)
      return dayName(day)
  }
  // Only the one, and it has just been: the same day next week.
  return pitchToday(save) ? dayName(save.day) : null
}

/** On the pier: once a week, on a Saturday, as soon as the awning has its pegs. From five until ten, unless something else is on. */
export function stallIsOn(save: Save): boolean {
  return openPitch(save)?.area === 'pier'
}

/** Who comes this evening and what they pick up, out of what is in the box. */
export function stallDay(village: Village, save: Save): StallDay {
  const dice = createDice(save, 'stall')
  const { fewestToTalk, mostToTalk, paysFrom, paysTo } = village.rules.stall
  const box = Object.keys(save.stock).sort().flatMap(item => Array.from({ length: save.stock[item]! }, () => item))
  const sold = dice.shuffle(box).slice(0, stallSells(save))
  const talking = dice.int(fewestToTalk, mostToTalk)
  const talkers = sold.slice(0, talking).map((key, index) => {
    const copy = readCopy(key)
    const price = copySells(village, copy)
    return { index, ...copy, price, limit: Math.round(price * dice.int(paysFrom, paysTo)) / 100, roll: dice.int(0, 999) }
  })
  return { talkers, quietly: sold.slice(talking) }
}

/** "Call it £18": a fifth off, in whole pounds. */
export function fifthOff(price: number): number {
  return Math.round(price * (100 - rules.stall.knocksOff) / 100)
}

/** You can only say whose it was when it was somebody's: one of the 60 parts, and not a dragon egg. */
export function hasStory(village: Village, item: string): boolean {
  return village.parts.some(({ id }) => id === item)
}

/** What a talker does with your answer. */
export function answer(village: Village, { item, price, limit }: Talker, says: Answer): Sale {
  if (says === 'whose')
    return hasStory(village, item) ? { bought: true, paid: price } : { bought: false, paid: 0 }
  const asking = says === 'ticket' ? price : fifthOff(price)
  return asking <= limit ? { bought: true, paid: asking } : { bought: false, paid: 0 }
}

/**
 * The end of the evening, however late the talking ran on. What sold is paid for and out of the box, and a friend of
 * anyone who heard whose it was will order one on Monday. Somebody you gave no answer to is told what is on the ticket.
 */
export function closeStall(village: Village, save: Save, evening: StallDay, answers: readonly Answer[]): Save {
  if (!pitchToday(save) || save.lastStall === save.day || !isInTheBox(save, evening))
    return save
  const talked = evening.talkers.map((talker) => {
    const says = answers[talker.index] ?? 'ticket'
    return { item: talker.item, key: copyKey(talker), says, ...answer(village, talker, says) }
  }).filter(({ bought }) => bought)
  const sales = [...talked, ...evening.quietly.map(key => ({ key, paid: copySells(village, readCopy(key)) }))]
  const friends = talked.filter(({ says }) => says === 'whose').map(({ item }) => item)
  const after = {
    ...save,
    stock: takeOut(save.stock, sales.map(({ key }) => key)),
    friends: [...save.friends, ...friends],
    lastStall: save.day,
  }
  return bank(after, { what: 'stall', count: sales.length, money: sales.reduce((sum, { paid }) => sum + paid, 0) })
}

/** An evening drawn from this box, and not from one that has been sold out of since. An empty one is no evening at all. */
function isInTheBox(save: Save, { talkers, quietly }: StallDay): boolean {
  const items = [...talkers.map(copyKey), ...quietly]
  return items.length > 0 && items.every(item => items.filter(other => other === item).length <= (save.stock[item] ?? 0))
}

function takeOut(stock: Save['stock'], items: string[]): Save['stock'] {
  const left = Object.entries(stock).map(([item, count]) => [item, count - items.filter(other => other === item).length] as const)
  return Object.fromEntries(left.filter(([, count]) => count > 0))
}
