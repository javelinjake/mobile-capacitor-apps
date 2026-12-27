import type { Beach, Ending, Save, Scoop } from '@ld/high-tide-core'
import { beachById, dailyDiggingOn, dailyFor, dailyLastDiggingOn, dailyRecordOf, dailyTideFinished, diggingOn, FREE_BEACHES, groupOf, keepDailyDigging, keepDigging, lastDiggingOn, numberOf, recordOf, tideFinished } from '@ld/high-tide-core'
import { longDateName } from './clock'

/** What is being played: one of the numbered beaches, or a daily one, which goes by its date. */
export type Ground = { kind: 'beach', id: string, beach: Beach } | { kind: 'daily', date: string, beach: Beach }

export function findBeach(id: string | undefined): Ground | undefined {
  const beach = id === undefined ? undefined : beachById(id)
  return beach && { kind: 'beach', id: beach.id, beach }
}

export function findDaily(date: string | undefined): Ground | undefined {
  const beach = date !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(date) ? dailyFor(date) : undefined
  return beach && { kind: 'daily', date: date!, beach }
}

/** "Beach 14 of 40", "Night tides, 3 of 20", or a daily's date. */
export function whereabouts(ground: Ground): string {
  if (ground.kind === 'daily')
    return longDateName(ground.date)
  const number = numberOf(ground.beach)
  if (number <= FREE_BEACHES)
    return `Beach ${number} of ${FREE_BEACHES}`
  const group = groupOf(ground.beach)!
  return `${group.name}, ${group.beaches.indexOf(ground.beach) + 1} of ${group.beaches.length}`
}

export const scoopsLeftHere = (save: Save, ground: Ground): Scoop[] => ground.kind === 'daily' ? dailyDiggingOn(save, ground.date) : diggingOn(save, ground.id)
/** Tides that have been and gone here. Every one of them had a castle of its own. */
export const tidesHere = (save: Save, ground: Ground): number => (ground.kind === 'daily' ? dailyRecordOf(save, ground.date) : recordOf(save, ground.id)).tides
/** The last tide here, for its clip: what had been dug, and which go it was. */
export function lastTideHere(save: Save, ground: Ground): { scoops: Scoop[], goes: number } {
  const scoops = ground.kind === 'daily' ? dailyLastDiggingOn(save, ground.date) : lastDiggingOn(save, ground.id)
  return { scoops, goes: Math.max(0, tidesHere(save, ground) - 1) }
}

export function keepHere(save: Save, ground: Ground, scoops: readonly Scoop[]): Save {
  return ground.kind === 'daily' ? keepDailyDigging(save, ground.date, scoops) : keepDigging(save, ground.id, scoops)
}

export function finishHere(save: Save, ground: Ground, scoops: readonly Scoop[], ending: Ending): Save {
  return ground.kind === 'daily' ? dailyTideFinished(save, ground.date, ground.beach, scoops, ending) : tideFinished(save, ground.beach, scoops, ending)
}

/** What the counts call it. */
export const nameForCounts = (ground: Ground) => ground.kind === 'daily' ? 'daily' : ground.id
