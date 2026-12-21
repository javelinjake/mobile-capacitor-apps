import type { Edition } from './edition'
import type { MissCopy, MissKind } from './misses'
import { missConfigProblems } from './misses'

/**
 * Every number the game uses. Nothing in the rules hard-codes a fee, a time or a limit: it comes from here, so a
 * change of balance is a config change, and the app and the api always agree. The defaults are an edition's
 * (`editions/football.ts`): there is no config that belongs to no sport.
 */

/** The bands every edition has. An edition or the admin may rename and reprice them, never add or drop one. */
export const BAND_IDS = ['marquee', 'big-money', 'solid', 'bargain', 'steal', 'free'] as const
export type BandId = (typeof BAND_IDS)[number]

/** How a signing was scored: a band for a valid answer, or a panic buy. */
export type SigningBand = BandId | 'panic'

export interface FeeBand {
  id: BandId
  label: string
  /** The answer lands in this band when its share of players is at least this (bands are checked top down). */
  minShare: number
  /** In millions of pounds. */
  fee: number
}

/** A topic's id. Which topics exist is the edition's list (`Edition.topics`), so each sport has its own. */
export type Topic = string

export const NOTIFICATION_TYPES = [
  'todays-five',
  'mate-played',
  'teaser',
  'last-one-in',
  'evening-reminder',
  'nudge',
  'full-time',
  'knocked-off-top',
  'weekly-result',
] as const
export type NotificationType = (typeof NOTIFICATION_TYPES)[number]

export const STORY_CARD_TYPES = [
  'table-move',
  'free-transfer',
  'same-shout',
  'great-minds',
  'bargain',
  'panic-buy',
  'splashed',
  'lone-wolf',
  'on-a-run',
] as const
export type StoryCardType = (typeof STORY_CARD_TYPES)[number]

/**
 * The wordings a story card can take: one card type may have several (a panic buy that was skipped, timed out or
 * wrong). Each is two lines for the two broadcast bars, with `{name}`-style gaps the rules fill in.
 */
export const STORY_LINE_IDS = [
  'same-shout-two',
  'same-shout-many',
  'same-miss-two',
  'same-miss-many',
  'great-minds',
  'free-transfer',
  'bargain',
  'splashed',
  'panic-many',
  'panic-skip',
  'panic-timeout',
  'panic-wrong',
  'lone-wolf',
  'top-last-day',
  'top-day-left',
  'top-days-left',
  'on-a-run',
] as const
export type StoryLineId = (typeof STORY_LINE_IDS)[number]
export type StoryLines = [string, string]

export interface GameConfig {
  version: number
  questionsPerDay: number
  /** The answer clock for each question. */
  answerSeconds: number
  /** Extra time the server allows for a slow connection before an answer counts as late. */
  lateAllowanceMs: number
  /** A game started before midnight may finish this long after it. What is left then is panic buys. */
  finishGraceMinutes: number
  /** Suggestions: nothing shows below this many letters, and never more than `maxSuggestions`. */
  minChars: number
  maxSuggestions: number
  bands: FeeBand[]
  panicFee: number
  panicLabel: string
  /** A day not played counts this much in the week table. */
  missedDayFee: number
  /** How many closed days can still be played as a past day, which counts for nothing. 0 switches past days off. */
  pastDays: number
  league: {
    maxMembers: number
    nameMaxLength: number
    displayNameMaxLength: number
    /** Joins, creates and leaves per hour, per player. */
    changesPerHour: number
  }
  notifications: {
    maxPerDay: number
    /** Local hour the evening reminder goes out if a player has not played. */
    eveningReminderHour: number
    /** The "today's five" alert goes out at the player's usual play time, or this hour before there is one. */
    defaultPlayHour: number
    nudgesPerMatePerDay: number
  }
  storyCards: {
    min: number
    max: number
    /** Higher shows first. */
    priority: Record<StoryCardType, number>
    /** Daily wins in a row before "On a run" fires. */
    runLength: number
    /** The two lines of each card (`story-cards.ts` lists what each may use). */
    copy: Record<StoryLineId, StoryLines>
  }
  reactions: string[]
  /** The £50m misses: what each kind is called and the jokes that go with it. */
  misses: {
    /** A wrong pick this well known (1 to 100) is a `big-name` miss. */
    bigNameFame: number
    copy: Record<MissKind, MissCopy>
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * `value` laid over `base` object by object, so a partial nested override (`{ league: { maxMembers: 30 } }`) keeps the
 * rest of `league`. Lists and single values are replaced whole. Fields `base` does not have are dropped: an old saved
 * config with a field since removed still loads.
 */
function mergeOver(base: unknown, value: unknown): unknown {
  if (value === undefined)
    return base
  if (!isRecord(base) || !isRecord(value))
    return value
  return Object.fromEntries(Object.keys(base).map(key => [key, mergeOver(base[key], value[key])]))
}

/** Every field whose type differs from the default's: a number must be a finite number, a list a list, and so on. */
function typeProblems(value: unknown, shape: unknown, path: string): string[] {
  if (Array.isArray(shape)) {
    if (!Array.isArray(value))
      return [`${path} must be a list`]
    return shape.length === 0 ? [] : value.flatMap((item, i) => typeProblems(item, shape[0], `${path}[${i}]`))
  }
  if (isRecord(shape)) {
    if (!isRecord(value))
      return [`${path || 'the config'} must be an object`]
    return Object.keys(shape).flatMap(key => typeProblems(value[key], shape[key], path ? `${path}.${key}` : key))
  }
  if (typeof shape === 'number')
    return typeof value === 'number' && Number.isFinite(value) ? [] : [`${path} must be a number`]
  return typeof value === typeof shape ? [] : [`${path} must be a ${typeof shape}`]
}

/**
 * Checks a config read from storage, laid over the edition's defaults (see `mergeOver`). Throws with every problem, so
 * a bad edit in the admin is refused.
 */
export function parseConfig(value: unknown, edition: Pick<Edition, 'config'>): GameConfig {
  const defaults = edition.config
  const typed = typeProblems(value, {}, '')
  if (typed.length > 0)
    throw new Error(`Game config: ${typed.join('; ')}.`)
  const config = mergeOver(defaults, value) as GameConfig
  const wrongTypes = typeProblems(config, defaults, '')
  if (wrongTypes.length > 0)
    throw new Error(`Game config: ${wrongTypes.join('; ')}.`)
  const problems: string[] = []
  if (!Number.isInteger(config.questionsPerDay) || config.questionsPerDay < 1 || config.questionsPerDay > 10)
    problems.push('questionsPerDay must be 1 to 10')
  if (!(config.answerSeconds >= 5 && config.answerSeconds <= 120))
    problems.push('answerSeconds must be 5 to 120')
  if (!Array.isArray(config.bands) || config.bands.length === 0) {
    problems.push('bands must not be empty')
  }
  else {
    const ids = config.bands.map(band => band.id)
    if (ids.some(id => !(BAND_IDS as readonly string[]).includes(id)) || new Set(ids).size !== ids.length)
      problems.push(`each band id must be one of ${BAND_IDS.join(', ')}, used once`)
    for (let i = 1; i < config.bands.length; i++) {
      if (config.bands[i]!.minShare >= config.bands[i - 1]!.minShare)
        problems.push('bands must be ordered from the most common answers down')
      if (config.bands[i]!.fee > config.bands[i - 1]!.fee)
        problems.push('a rarer band must never cost more')
    }
    if (config.bands.at(-1)!.minShare !== 0)
      problems.push('the last band must start at a share of 0')
    if (config.panicFee <= config.bands[0]!.fee)
      problems.push('a panic buy must cost more than the most obvious answer')
  }
  if (config.missedDayFee < config.panicFee * config.questionsPerDay)
    problems.push('a missed day must cost at least five panic buys, so skipping never beats playing')
  if (!Number.isInteger(config.pastDays) || config.pastDays < 0 || config.pastDays > 14)
    problems.push('pastDays must be a whole number from 0 to 14')
  if (config.storyCards.min > config.storyCards.max)
    problems.push('storyCards.min must not exceed storyCards.max')
  for (const id of STORY_LINE_IDS) {
    const lines = config.storyCards.copy?.[id]
    if (!Array.isArray(lines) || lines.length !== 2 || lines.some(line => typeof line !== 'string'))
      problems.push(`storyCards.copy.${id} needs two lines`)
  }
  problems.push(...missConfigProblems(config))
  if (problems.length > 0)
    throw new Error(`Game config: ${problems.join('; ')}.`)
  return config
}
