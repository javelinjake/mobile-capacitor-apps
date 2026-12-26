import type { DayName, Month } from '../rules/calendar'
import type { HowFar, Planted } from '../rules/planted'
import type { Save, Village, Who } from '../rules/types'
import type { Weather } from '../rules/weather'
import { BEDTIME, dayName, monthOf } from '../rules/calendar'
import { helpers } from '../rules/helpers'
import { isDone } from '../rules/items'
import { asksToday, isForJob } from '../rules/jobs'
import { areBeesIn, howFarOn, isTooColdToSitOut } from '../rules/planted'
import { village } from '../rules/village'
import { weatherOn } from '../rules/weather'

/** When a line counts, or a scene is due. They only ever look at the save. */
export type When = (village: Village, save: Save) => boolean

export function all(...tests: When[]): When {
  return (village, save) => tests.every(test => test(village, save))
}

export function any(...tests: When[]): When {
  return (village, save) => tests.some(test => test(village, save))
}

export function not(test: When): When {
  return (village, save) => !test(village, save)
}

/** All of these are mended. */
export function after(...parts: string[]): When {
  return (village, save) => parts.every(part => isDone(village, save, part))
}

/** It is not mended yet. */
export function before(part: string): When {
  return not(after(part))
}

/** It was fitted today. */
export function today(part: string): When {
  return all(after(part), not(daysAfter(part, 1)))
}

/** The part was fitted, and that was at least this many mornings ago. */
export function daysAfter(part: string, days: number): When {
  return (village, save) => isDone(village, save, part) && save.day >= save.fitted[part]!.day + days
}

/**
 * Word gets round. Whatever people do about a thing being mended (come and look, sleep better, put a cloth on), they do it
 * from the next morning, never in the minute you mend it. Maps and pictures only have the save to go by, so this does too.
 */
export const hasGotRound = (part: string) => (save: Save) => daysAfter(part, 1)(village, save)

/** It is in your notebook. */
export function asked(part: string): When {
  return (_, save) => save.asked.includes(part)
}

/** Whoever wants it could ask for it today. */
export function couldAsk(part: string): When {
  return (village, save) => asksToday(village, save).some(({ id }) => id === part)
}

/** A scene that has already played. */
export function seen(scene: string): When {
  return (_, save) => save.seen.includes(scene)
}

/** They have started helping. The rules say who and when, so what they say can never disagree with what they do. */
export function helps(who: Who): When {
  return (village, save) => helpers(village, save).includes(who)
}

/**
 * Marta says so when the digger’s wheel goes in, at whatever hour that is: so it is true from when you set off with the
 * wheel, and until the next morning. Unless you have a look at the sign before then: nobody else is holding that ladder.
 */
export function wrenIsAsleep(save: Save): boolean {
  const { 'digger-wheel': wheel, 'missing-f': letter } = save.fitted
  const isUpForTheSign = save.found.includes('missing-f') || letter?.day === save.day
  return wheel ? wheel.day === save.day && !isUpForTheSign : save.carrying.some(isForJob('digger-wheel'))
}

/** From when the light has been round until you go to bed: one night, and unlike any other. */
export const isNightOfTheLight = (save: Save) => save.seen.includes('the-light') && save.fitted['lens-gear']?.day === save.day

/** Mags has taken the red boat out past the light. Not with a split catch: then she is waiting in it for a new one. */
export const isRedBoatOut = (save: Save) => isNightOfTheLight(save) && !save.asked.includes('hatch-catch')

/** The lighthouse is lit. */
export const lit = after('lens-gear')
export const hasTicket: When = (_, save) => save.hasTicket
/** From one hour until another, on any day. */
export const between = (from: number, until: number): When => (_, save) => save.minute >= from * 60 && save.minute < until * 60
/** The first morning after the light, until noon. Bex has just said there is somebody on the step. */
export const isMorningAfter = (save: Save) => all(daysAfter('lens-gear', 1), not(daysAfter('lens-gear', 2)), between(0, 12))(village, save)
/** The two o’clock train is at the platform, where it stands until four. */
export const trainIsIn = between(14, 16)
export const isDay = (name: DayName): When => (_, save) => dayName(save.day) === name
/** In one of these months, of any year. A line about the heat has no business in January. */
export const inMonths = (...months: Month[]): When => (_, save) => months.includes(monthOf(save.day))
/** The sky is doing one of these today. */
export const weatherIs = (...skies: Weather[]): When => (_, save) => skies.includes(weatherOn(save))
/** What somebody planted is this far on. The drawings go by the same table. */
export const isPlanted = (what: Planted, ...howFar: HowFar[]): When => (_, save) => howFar.includes(howFarOn(what, monthOf(save.day)))
export const beesAreIn: When = (_, save) => areBeesIn(monthOf(save.day))
export const tooColdToSitOut: When = (_, save) => isTooColdToSitOut(monthOf(save.day))
export const isEvening: When = (_, save) => save.minute >= BEDTIME
/** Once a year, she says. It takes Mrs Lall a week to wind it on a Tuesday for no reason, and then it is every Tuesday. */
export const isMusicOut = all(isDay('Tuesday'), daysAfter('music-box-key', 7))
