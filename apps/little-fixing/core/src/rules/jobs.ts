import type { AreaId, Fitted, Part, PlaceId, Print, Save, Village } from './types'
import { NEAT_PAYS_MORE } from '../bench/numbers'
import { isInTheStoryYet, isOfAChapter } from './chapter-jobs'
import { isDesign } from './designs'
import { createDice } from './dice'
import { printKey } from './finishes'
import { everyPart, find, forSale, isDone } from './items'
import { printing } from './printers'
import { rewarded } from './sets'
import { bank } from './takings'
import { rules } from './village'
import { isItsTurn, isVillage, isVillageOpen, villageCalled, villageOf } from './villages'

/**
 * Who asks for what, and what happens when it goes in. Every action is a save going in and a new save coming out:
 * nothing is changed in place, and an action that cannot happen gives back the very same save. A dice roll is always
 * passed in, or comes from the save's own seed.
 */

/** Your own place and the high street, for as long as you like. The ticket is for everywhere past them. */
const FREE_AREAS: AreaId[] = ['home', 'street']

/** The only thing in the village that is in pieces. */
const LENS_GEAR = 'lens-gear'

/** You can walk there: the way in is mended, and past the high street you hold the ticket. Down the line, the railcar goes there. */
export function canGo(save: Save, area: AreaId): boolean {
  if (isVillage(area))
    return save.hasTicket && isVillageOpen(save, area)
  return save.open.includes(area) && (save.hasTicket || FREE_AREAS.includes(area))
}

/** The one ticket, bought or restored. Everything already mended the other side of the tram is open at once. */
export function giveTicket(save: Save): Save {
  return save.hasTicket ? save : { ...save, hasTicket: true }
}

/** Whether where you work is at least this big. */
export function bigEnough(village: Village, save: Save, place: PlaceId | undefined): boolean {
  const size = (id: PlaceId) => village.places.findIndex(candidate => candidate.id === id)
  return place === undefined || size(save.place) >= size(place)
}

/** Its day has not come round: the greenhouse is not too warm until June. Nobody asks for it before then, and nor can you find it. */
export const isTooEarly = (save: Save, { from = 1 }: Part) => save.day < from

/** Broken, not in the notebook, late enough in the year, and with what it takes to mend it: somewhere big enough to work, and a plastic you can buy. */
export function isToMend(village: Village, save: Save, part: Part): boolean {
  return !isDone(village, save, part.id)
    && !save.asked.includes(part.id)
    && !isTooEarly(save, part)
    && bigEnough(village, save, part.place)
    && isItsTurn(save, part.id)
    && isInTheStoryYet(save, part.id)
    && (part.plastic !== 'Nylon' || isDone(village, save, 'reel-handle'))
}

/** Who can ask for something today. */
export function asksToday(village: Village, save: Save): Part[] {
  return everyPart(village).filter(part =>
    !part.comesFrom
    && isToMend(village, save, part)
    && canGo(save, part.askAt ?? part.area)
    && part.needs.every(id => isDone(village, save, id))
    && isFreeToAsk(village, save, part))
}

/**
 * One request open at a time, and a few mornings between them. What you found yourself is not a request, so it never holds
 * one up, and nor does a side quest. Down the line there is no waiting at all: you have come an hour, and they tell you all
 * of it. Nor is there in a chapter with months of its own, where each thing has a morning already.
 */
export function isFreeToAsk(village: Village, save: Save, { id, who }: Part): boolean {
  if (villageOf(id) || isOfAChapter(id))
    return true
  return !save.asked.map(other => find(village, other)).some(part => part.who === who && !part.comesFrom && !isOfAChapter(part.id) && !save.found.includes(part.id))
    && save.day >= asksAgainOn(village, save, who)
}

/**
 * The first morning somebody can ask for anything more. How long they leave it comes from who they are and the day you
 * last did something for them, so it is the same however often the app is opened, and two people finished on the same
 * day do not always come back on the same one.
 */
function asksAgainOn({ rules }: Village, { seed, lastFitted }: Save, who: Part['who']): number {
  const day = lastFitted[who]
  if (day === undefined)
    return 1
  const { fewestMornings, mostMornings } = rules.asking
  return day + createDice({ seed, day }, `asks-${who}`).int(fewestMornings, mostMornings)
}

/**
 * You can take this on by looking at it, with nobody asking: no waiting your turn, and no mornings in between. Never one of the
 * big ones the story turns on. Somebody always asks for those.
 */
export function canFind(village: Village, save: Save, partId: string): boolean {
  const part = find(village, partId)
  return part.findAfter !== undefined
    && part.findAfter.every(id => isDone(village, save, id))
    && isToMend(village, save, part)
    && canGo(save, part.area)
}

/** You have seen it is broken, and it goes in your notebook without anybody asking. */
export function takeOn(village: Village, save: Save, partId: string): Save {
  return canFind(village, save, partId) ? { ...save, asked: [...save.asked, partId], found: [...save.found, partId] } : save
}

/** Someone tells you what is broken: the job goes in your notebook. */
export function ask(village: Village, save: Save, partId: string): Save {
  if (!asksToday(village, save).some(part => part.id === partId))
    return save
  return { ...save, asked: [...save.asked, partId] }
}

/** You have measured it. Only something somebody asked for. */
export function measure(save: Save, partId: string): Save {
  if (!save.asked.includes(partId) || save.measured.includes(partId))
    return save
  return { ...save, measured: [...save.measured, partId] }
}

/** A print of this part for whoever asked, and not one of the copies you sell. */
export const isForJob = (partId: string) => (print: Print) => print.part === partId && print.for === undefined

/** How many of the plates you have laid out, and not started, have one on for this job. */
export const platesWith = (save: Save, partId: string): number => save.plates.filter(({ things }) => things.some(({ item, for: whoFor }) => item === partId && whoFor === undefined)).length

/** How many more to print for this job: none once a copy is on its way, and for the lens gear up to all eight. */
export function stillToPrint(village: Village, save: Save, partId: string): number {
  if (!save.asked.includes(partId))
    return 0
  const { pieces = 1 } = find(village, partId)
  const wanted = isDone(village, save, partId) ? 1 : pieces - (save.fitted[partId]?.pieces ?? 0)
  const copies = [...printing(save), ...save.shelf, ...save.carrying].filter(isForJob(partId))
  return Math.max(0, wanted - copies.length - platesWith(save, partId))
}

/** In the notebook again because you want to do it better. Nobody asked, it pays nothing, and the one that is in still works. */
export function isDoingAgain(village: Village, save: Save, partId: string): boolean {
  return save.asked.includes(partId) && save.found.includes(partId) && isDone(village, save, partId)
}

/** Asked for again though the first is as good as new: after the ending, somebody wants another. They pay for it. */
export function wantsAnother(village: Village, save: Save, partId: string): boolean {
  const { plastic, pieces } = find(village, partId)
  return !pieces && save.asked.includes(partId) && !save.found.includes(partId) && isDone(village, save, partId) && save.fitted[partId]!.plastic === plastic
}

/** Asked for again because the first was the wrong plastic. Mending it a second time pays nothing. */
export function hasCracked(village: Village, save: Save, partId: string): boolean {
  return save.asked.includes(partId) && isDone(village, save, partId) && !save.found.includes(partId) && !wantsAnother(village, save, partId)
}

/** Takes one finished part for a job, if you have a hand free: from your printers, or from the workbench you are at. */
export function pickUp(save: Save, partId: string, bench?: Print['bench']): Save {
  // The newest: anyone who printed it twice changed their mind about the plastic.
  const index = save.shelf.findLastIndex(print => isForJob(partId)(print) && print.bench === bench)
  // One of each thing at a time, but for the lens gear: with a bag, two of its pieces go up the lighthouse together.
  const atOnce = partId === LENS_GEAR && save.canCarry > 1 ? rules.carrying.lensPieces : 1
  const isEnough = !save.asked.includes(partId) || save.carrying.filter(isForJob(partId)).length >= atOnce
  if (index < 0 || isEnough || save.carrying.length >= save.canCarry)
    return save
  // The props come off in your hands.
  const { hasProps: _props, ...print } = lifted(save.shelf[index]!)
  return { ...save, shelf: save.shelf.filter((_, position) => position !== index), carrying: [...save.carrying, print] }
}

/** Off the printer or the workbench it was waiting on. */
export function lifted({ bench: _bench, printer: _printer, ...print }: Print): Print {
  return print
}

/**
 * When each person’s wait for their next request counts from. Putting right one that cracked is not a new job, so it does
 * not start the wait again. Nor does anything you found yourself, unless it is the first thing you ever did for them: the
 * more you look into, the sooner things happen, and never the later. A side quest never makes a repair wait, and nor does a chapter.
 */
function waitsFrom(village: Village, save: Save, { id, who, comesFrom }: Part): Save['lastFitted'] {
  const isExtra = comesFrom !== undefined || isOfAChapter(id) || (save.found.includes(id) && save.lastFitted[who] !== undefined)
  return isExtra || hasCracked(village, save, id) ? save.lastFitted : { ...save.lastFitted, [who]: save.day }
}

/** What a neat job pays, out of what the job pays. */
export const neatPay = (money: number): number => Math.round(money * (100 + NEAT_PAYS_MORE) / 100)

/** The right plastic, and everything it asked of you at the bench was right as well. */
export const isMadeNeatly = (part: Part, { plastic, skills, isNeat }: Print): boolean => plastic === part.plastic && (isNeat === true || !skills)

/**
 * How it is remembered. All eight pieces of the lens gear have to be neat for that one to be, and any mistake in them
 * shows. A hook that has turned brass stays brass.
 */
function howItWent(before: Fitted | undefined, isAgain: boolean, isNeat: boolean, mistake: Print['mistake']): Pick<Fitted, 'isNeat' | 'mistake'> {
  const isBrass = isAgain ? isNeat || before?.isNeat : isNeat && (!before || before.isNeat)
  const shows = mistake ?? (isAgain ? undefined : before?.mistake)
  return { ...(isBrass ? { isNeat: true } : {}), ...(shows ? { mistake: shows } : {}) }
}

/**
 * Fits a part you are holding where somebody asked for it. The wrong plastic fits, pays and opens the way just the same,
 * then droops, and cracks some days later. `roll` is the dice for how soon, from 0 up to 1. Mending it a second time pays
 * nothing. A neat one that asked anything of you at the bench pays a quarter more, and you are that much better at it.
 * The last thing in a place brings what that place gives you: here, at home, or in a village down the line.
 */
export function fit(village: Village, save: Save, partId: string, roll: number): Save {
  const index = save.carrying.findIndex(isForJob(partId))
  if (index < 0 || !save.asked.includes(partId))
    return save
  const part = find(village, partId)
  const { wrongOneCracksFrom, wrongOneCracksBy } = village.rules.plastic
  const print = save.carrying[index]!
  const { plastic, skills = [], mistake } = print
  const isNeat = isMadeNeatly(part, print)
  const again = isDone(village, save, partId)
  const pieces = again ? save.fitted[partId]!.pieces : (save.fitted[partId]?.pieces ?? 0) + 1
  const finished = pieces >= (part.pieces ?? 1)
  const first = finished && !again
  // The pegboard says the day it was first mended, however often it is done again.
  const day = again ? save.fitted[partId]!.day : save.day
  // The one that was drooping has just come out.
  const cracks = again ? save.cracks.filter(crack => crack.part !== partId) : save.cracks

  const after: Save = {
    ...save,
    carrying: save.carrying.filter((_, position) => position !== index),
    asked: finished ? save.asked.filter(id => id !== partId) : save.asked,
    fitted: { ...save.fitted, [partId]: { day, plastic, pieces, ...howItWent(save.fitted[partId], again, isNeat, mistake) } },
    skills: isNeat ? { ...save.skills, ...Object.fromEntries(skills.map(skill => [skill, (save.skills[skill] ?? 0) + 1])) } : save.skills,
    found: finished ? save.found.filter(id => id !== partId) : save.found,
    lastFitted: finished ? waitsFrom(village, save, part) : save.lastFitted,
    cracks: plastic === part.plastic ? cracks : [...cracks, { part: partId, day: save.day + wrongOneCracksFrom + Math.floor(roll * (wrongOneCracksBy - wrongOneCracksFrom + 1)), since: save.day }],
    open: first && part.opens && !save.open.includes(part.opens) ? [...save.open, part.opens] : save.open,
  }
  if (!finished)
    return after
  const money = first ? part.pays : wantsAnother(village, save, partId) ? part.sells : 0
  return bank(rewarded(village, putSparesAway(village, after, partId)), { what: 'mended', count: 1, money: isNeat && skills.length > 0 ? neatPay(money) : money })
}

/** Printed one too many: once the job is done, the copies still on the shelf go in the box for the stall. */
function putSparesAway(village: Village, save: Save, partId: string): Save {
  const spares = save.shelf.filter(isForJob(partId))
  return spares.length === 0 ? save : intoTheBox(village, { ...save, shelf: save.shelf.filter(print => !spares.includes(print)) }, spares)
}

/** Into the box, with your drawings and whatever is for the stall. A spare piece of the lens gear is no use to anybody, so it is just gone. */
export function intoTheBox(village: Village, save: Save, prints: readonly Print[]): Save {
  const stock = { ...save.stock }
  for (const print of prints) {
    const key = printKey(print)
    if (isDesign(village, print.part) || forSale(village, save).some(({ id }) => id === print.part))
      stock[key] = (stock[key] ?? 0) + 1
  }
  return { ...save, stock }
}

/** The place's name, for a screen or a sentence. */
export function areaName(village: Village, id: AreaId): string {
  return isVillage(id) ? villageCalled(id).name : village.areas.find(area => area.id === id)!.name
}
