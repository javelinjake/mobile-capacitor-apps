import type { Design, FinishId, Save, Who } from '@ld/little-fixing-core'
import { areaName, designWords, findItem, finishCalled, hasHadTheirs, hasStall, pounds, presentsGiven, presentsOut, presentWords, readCopy, rooms, told, village, wishers, wishOf, yourDesigns } from '@ld/little-fixing-core'

/** The page of drawings in words: what you could make, what you have made, and who has let something slip. */

/** Every one of a drawing that is in the box, by what the box calls it: the plain ones first. */
export const madeOf = (save: Save, id: string): string[] => Object.keys(save.stock).filter(key => save.stock[key]! > 0 && readCopy(key).item === id).sort((one, two) => one.length - two.length || one.localeCompare(two))
const countOf = (save: Save, id: string) => madeOf(save, id).reduce((sum, key) => sum + save.stock[key]!, 0)
const underArm = ({ giving }: Save, id: string) => giving.underArm !== null && readCopy(giving.underArm).item === id
/** Somebody has one of these from you. */
const whoHas = (save: Save, id: string): Who | undefined => wishers(village).find(who => hasHadTheirs(save, who) && wishOf(village, who)!.design === id)

/** What you have one of comes first, and what somebody has had from you comes last, so the top of the page is always what there is to do. */
export function inOrder(save: Save): Design[] {
  const place = ({ id }: Design) => underArm(save, id) || countOf(save, id) > 0 ? 0 : whoHas(save, id) ? 2 : 1
  return yourDesigns(village, save).sort((one, other) => place(one) - place(other))
}

/** Under its name in the list. */
export function whereItIs(save: Save, { id }: Design): string {
  if (underArm(save, id))
    return 'Under your arm'
  const count = countOf(save, id)
  if (count > 0)
    return `${count} in the box`
  const who = whoHas(save, id)
  return who ? `${who} has one` : 'Not made yet'
}

/** What it is, before there is one. What it turned out to be good for, after. */
export function aboutIt(save: Save, { id }: Design): string {
  const isMade = underArm(save, id) || countOf(save, id) > 0 || whoHas(save, id) !== undefined
  return isMade ? designWords[id]!.does : designWords[id]!.about
}

export function takesAndSells(save: Save, { id }: Design): string {
  const { plastic, minutes, sells } = findItem(village, id)
  return `${plastic}, and ${told.howLong(minutes)} on a printer.${hasStall(save) ? ` It sells for ${pounds(sells)}.` : ''}`
}

/** "Plain, 2" and "Silk, 1", to choose between. */
export function lookWords(save: Save, key: string): string {
  const { finish } = readCopy(key)
  return `${finish ? finishCalled(village, finish as FinishId).name : 'Plain'}, ${save.stock[key]}`
}

/** "Bee in silk", said the way anybody would. */
export function armWords(key: string): string {
  const { item, finish } = readCopy(key)
  return `${findItem(village, item).name}${finish ? ` in ${finishCalled(village, finish as FinishId).name.toLowerCase()}` : ''}`
}

export interface Slip { who: Who, words: string }
/** What people have let slip, for as long as they are still without it. */
export const letSlip = (save: Save): Slip[] => save.giving.heard.filter(who => !hasHadTheirs(save, who)).map(who => ({ who, words: presentWords[who]!.hint }))

/** How it is going, at the top. Never how many there are to go. */
export function drawingsWords(save: Save): string {
  if (presentsGiven(save) > 0)
    return 'Nobody needs any of these. That’s what’s nice about them.'
  return 'Nobody needs any of these. Print one for the stall, or for somebody who’d like it.'
}

export interface Given { who: Who, words: string }
/** Where each present has ended up, the latest first. */
export function given(save: Save): Given[] {
  return presentsOut(village, save)
    .sort((one, two) => save.presents[two.who]! - save.presents[one.who]!)
    .map(({ who, key, room }) => ({ who, words: `The ${armWords(key).toLowerCase()}. ${room.outside ? areaName(village, room.area) : rooms[room.id].name}.` }))
}

export const howManyDrawings = (save: Save): number => yourDesigns(village, save).length
