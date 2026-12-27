import type { Ending } from '../play/ending'
import type { Beach, Scoop } from '../tide/types'
import type { DailyRecord, MateScore, Save } from './save'
import { addDays } from '@ld/utils/date/local-time'
import { dailyFor, FIRST_DAILY } from '../daily'
import { starsFor } from '../play/castle'
import { playTide } from '../play/ending'
import { readScoops, writeScoops } from '../play/scoop-code'
import { scoopsFor } from '../play/scoops'
import { isBetterScore } from './progress'
import { LONGEST_NAME } from './save'

const NOT_PLAYED: DailyRecord = { tides: 0, stars: 0 }

export const dailyRecordOf = (save: Save, date: string): DailyRecord => save.dailies[date] ?? NOT_PLAYED

const changeDaily = (save: Save, date: string, change: Partial<DailyRecord>): Save => ({ ...save, dailies: { ...save.dailies, [date]: { ...dailyRecordOf(save, date), ...change } } })

/** Today's is free, as often as they like. Past ones come with the purchase. Nobody can play tomorrow's. */
export function canPlayDaily(save: Save, date: string, today: string): boolean {
  return date >= FIRST_DAILY && date <= today && (date === today || save.unlocked)
}

/** Every day so far, newest first, without today. */
export function pastDailies(today: string): string[] {
  const dates: string[] = []
  for (let date = addDays(today, -1); date >= FIRST_DAILY; date = addDays(date, -1))
    dates.push(date)
  return dates
}

/** Remembers a go, and leaves the sand clean. The best one is kept to send, and until one is won, the one that lasted longest. */
export function dailyTideFinished(save: Save, date: string, beach: Beach, scoops: readonly Scoop[], ending: Ending): Save {
  const record = dailyRecordOf(save, date)
  const tides = record.tides + 1
  const digging = writeScoops(scoops)
  const sand = { digging: '', lastDigging: digging }
  if (ending.left <= 0) {
    const lasted = ending.wave > (record.lostOn ?? 0) ? { lostOn: ending.wave, lostDigging: digging } : {}
    return changeDaily(save, date, { ...sand, tides, ...lasted })
  }
  const score = { scoops: ending.scoops, left: ending.left }
  const best = isBetterScore(score, record.best) ? { best: score, bestDigging: digging, stars: starsFor(beach, ending.left, ending.scoops) } : {}
  return changeDaily(save, date, { ...sand, tides, ...best })
}

export function keepDailyDigging(save: Save, date: string, scoops: readonly Scoop[]): Save {
  const digging = writeScoops(scoops)
  return (dailyRecordOf(save, date).digging ?? '') === digging ? save : changeDaily(save, date, { digging })
}

export const dailyDiggingOn = (save: Save, date: string): Scoop[] => readScoops(dailyRecordOf(save, date).digging ?? '') ?? []
export const dailyLastDiggingOn = (save: Save, date: string): Scoop[] => readScoops(dailyRecordOf(save, date).lastDigging ?? '') ?? []

export interface Row extends MateScore { isYou?: true }

/** Standing before washed away, fewest scoops, driest castle, then whoever got to the later wave. */
function inOrder(one: Row, two: Row): number {
  const isUp = (row: Row) => row.left > 0 ? 0 : 1
  return isUp(one) - isUp(two)
    || (one.left > 0 ? one.scoops - two.scoops || two.left - one.left : (two.lostOn ?? 0) - (one.lostOn ?? 0))
    || one.name.localeCompare(two.name)
}

/** Everybody with a go at a date's beach, best first. */
export function tableFor(save: Save, date: string): Row[] {
  const { best, stars, lostOn } = dailyRecordOf(save, date)
  const name = save.name ?? 'You'
  const you: Row[] = best
    ? [{ name, scoops: best.scoops, left: best.left, stars, isYou: true }]
    : lostOn ? [{ name, scoops: 0, left: 0, stars: 0, lostOn, isYou: true }] : []
  return [...you, ...(save.mates[date] ?? [])].sort(inOrder)
}

/** A daily result on its way to somebody else: who, which day, and the scoops, from which the rest can be played again. */
export interface SentResult { name: string, date: string, digging: string }

/** What this phone would send. The best go, or the one that lasted longest. */
export function resultToSend(save: Save, date: string): SentResult | undefined {
  const { bestDigging, lostDigging } = dailyRecordOf(save, date)
  const digging = bestDigging ?? lostDigging
  return save.name !== undefined && digging !== undefined ? { name: save.name, date, digging } : undefined
}

const PLAIN_NAME = new RegExp(`^\\S(?:.{0,${LONGEST_NAME - 2}}\\S)?$`, 'u')
/** A first name as it goes in the table: no spaces round it, nothing hidden in it, and not too long for the row. */
export function tidyName(text: string): string | undefined {
  const name = text.replaceAll(/[\p{C}\p{Z}]+/gu, ' ').trim().slice(0, LONGEST_NAME).trim()
  return PLAIN_NAME.test(name) ? name : undefined
}

/** Works out what a mate's scoops really do, by letting the tide in on them. Undefined for a result that cannot be right. */
export function checkResult({ name, date, digging }: SentResult): MateScore | undefined {
  const beach = /^\d{4}-\d{2}-\d{2}$/.test(date) ? dailyFor(date) : undefined
  const scoops = readScoops(digging)
  const tidied = tidyName(name)
  if (!beach || !scoops || !tidied || scoops.length > scoopsFor(beach))
    return undefined
  const { left, wave } = playTide(beach, scoops)
  return { name: tidied, scoops: scoops.length, left, stars: starsFor(beach, left, scoops.length), ...(left > 0 ? {} : { lostOn: wave }) }
}

/** A mate is known by their name, so sending again replaces what they sent before, unless it is worse. */
export function addMate(save: Save, date: string, mate: MateScore): Save {
  const others = save.mates[date] ?? []
  const before = others.find(({ name }) => name === mate.name)
  if (before && inOrder(before, mate) <= 0)
    return save
  return { ...save, mates: { ...save.mates, [date]: [...others.filter(({ name }) => name !== mate.name), mate] } }
}
