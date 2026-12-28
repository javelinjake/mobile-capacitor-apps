import type { Save, Village } from './types'
import { countUp } from './book'
import { morningBoxes } from './boxes'
import { BEDTIME, DAY_STARTS, FULL_DAY, NOD_OFF } from './calendar'
import { createDice } from './dice'
import { letThemHelp } from './helpers'
import { find, isDone, pegboard } from './items'
import { isFreeToAsk, wantsAnother } from './jobs'
import { putDown } from './kerb'
import { lettersCome } from './letters'
import { morningCards } from './notice-board'
import { boatComesIn } from './other-light'
import { clearUp } from './party'
import { runPrinters } from './printing'
import { sellFromTheWindow, whatComesToday } from './regulars'
import { rewarded } from './sets'
import { smallThingComes } from './small-things'

/** Time only ever passes here, in village minutes: never from the phone's own clock. */

/** The clock moves on. At 1am you nod off and wake up at home. */
export function passTime(village: Village, save: Save, minutes: number): Save {
  if (minutes <= 0)
    return save
  const later = run(village, save, Math.min(minutes, NOD_OFF - save.minute))
  return later.minute >= NOD_OFF ? toMorning(village, later) : later
}

/** Bed, any time from 8pm. */
export function sleep(village: Village, save: Save): Save {
  return save.minute < BEDTIME ? save : toMorning(village, save)
}

/**
 * Goes from one print finishing to the next, rather than minute by minute, so a whole night costs little more than a
 * minute. Nothing else happens by itself, and whoever helps does it the moment they can.
 */
function run(village: Village, save: Save, minutes: number): Save {
  const until = save.minute + minutes
  let now = letThemHelp(village, save)
  while (now.minute < until) {
    const step = Math.min(until - now.minute, untilNext(now))
    now = letThemHelp(village, { ...runPrinters(village, now, step), minute: now.minute + step })
  }
  return now
}

/** Village minutes until a print finishes. */
function untilNext(save: Save): number {
  return Math.min(...save.printers.flatMap(({ job }) => job ? [job.left] : []))
}

/**
 * 7am tomorrow. Prints finish overnight, with Dev starting more as they do. A part in the wrong plastic may have given
 * way, the day's boxes are in, whatever went from Pat’s window is paid for, and whoever helps by day is already at it.
 */
function toMorning(village: Village, save: Save): Save {
  const night = run(village, save, FULL_DAY + DAY_STARTS - save.minute)
  const morning = { ...putDown(night), day: save.day + 1, minute: DAY_STARTS, today: [] }
  return letThemHelp(village, morningCards(village, morningBoxes(village, withNewJobs(village, sellFromTheWindow(village, morning)))))
}

/**
 * What a morning brings by itself: whatever has given way, and after the ending, another of something. Then anything you are
 * owed for a place that was finished before there was a thank you for it, whoever comes on this day of the week, the post, and from January to March something small.
 * Last of all somebody adds it all up.
 */
export function withNewJobs(village: Village, morning: Save): Save {
  const today = whatComesToday(rewarded(village, somebodyWantsAnother(village, crackWrongOnes(village, clearUp(morning)))))
  return countUp(village, smallThingComes(lettersCome(village, boatComesIn(today))))
}

/** A cracked part goes back in the notebook. It waits while its person already wants something else. */
function crackWrongOnes(village: Village, save: Save): Save {
  let { asked } = save
  const waiting = save.cracks.filter((crack) => {
    const { who, comesFrom } = find(village, crack.part)
    // A side quest can wait for a year, so it is only kept waiting by one of its own kind.
    if (crack.day > save.day || asked.map(id => find(village, id)).some(other => other.who === who && other.comesFrom === comesFrom))
      return true
    asked = [...asked, crack.part]
    return false
  })
  return asked === save.asked ? save : { ...save, asked, cracks: waiting }
}

/**
 * The mornings after the ending. Somebody you have already mended something for wants another one, just the same: you
 * print it, take it to them, and they pay what it sells for. One of these waits at a time, so there is always somewhere
 * to walk to and never a pile of it, and the usual few mornings between one person's requests send you round everybody.
 */
function somebodyWantsAnother(village: Village, save: Save): Save {
  if (!isDone(village, save, 'lens-gear') || save.asked.some(id => wantsAnother(village, save, id)))
    return save
  const parts = pegboard(village, save).filter(part => save.fitted[part.id]!.plastic === part.plastic && !save.asked.includes(part.id) && isFreeToAsk(village, save, part))
  if (parts.length === 0)
    return save
  // Everybody has a turn, in an order of the village's own, and next time round they think of something else. With nothing but
  // luck in it the people with one thing each were after it six times in a winter.
  const dice = createDice({ seed: save.seed, day: 0 }, 'another')
  const people = dice.shuffle([...new Set(village.parts.map(part => part.who))])
  const turn = save.day % people.length
  const who = [...people.slice(turn), ...people.slice(0, turn)].find(person => parts.some(part => part.who === person))!
  const theirs = dice.shuffle(village.parts.filter(part => part.who === who)).filter(part => parts.includes(part))
  const { id } = theirs[Math.floor(save.day / people.length) % theirs.length]!
  return { ...save, asked: [...save.asked, id], measured: save.measured.includes(id) ? save.measured : [...save.measured, id] }
}
