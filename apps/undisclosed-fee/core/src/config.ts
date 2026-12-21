import type { MissCopy, MissKind } from './misses'
import { missConfigProblems } from './misses'

/**
 * Every number the game uses. Nothing in the rules hard-codes a fee, a time or a limit: it comes from here, so a
 * change of balance is a config change, and the app and the api always agree.
 */

export type BandId = 'marquee' | 'big-money' | 'solid' | 'bargain' | 'steal' | 'free'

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

export const TOPICS = ['premier-league', '90s-football', 'world-cups', 'european-nights', 'england', 'managers', 'cult-heroes'] as const
export type Topic = (typeof TOPICS)[number]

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
  }
  reactions: string[]
  /** The £50m misses: what each kind is called and the jokes that go with it. */
  misses: {
    /** A wrong pick this well known (1 to 100) is a `big-name` miss. */
    bigNameFame: number
    copy: Record<MissKind, MissCopy>
  }
}

export const DEFAULT_CONFIG: GameConfig = {
  version: 1,
  questionsPerDay: 5,
  answerSeconds: 30,
  lateAllowanceMs: 3000,
  finishGraceMinutes: 15,
  minChars: 3,
  maxSuggestions: 4,
  bands: [
    { id: 'marquee', label: 'Marquee signing', minShare: 0.25, fee: 40 },
    { id: 'big-money', label: 'Big money', minShare: 0.1, fee: 25 },
    { id: 'solid', label: 'Solid buy', minShare: 0.03, fee: 12 },
    { id: 'bargain', label: 'Bargain', minShare: 0.01, fee: 4 },
    { id: 'steal', label: 'Steal', minShare: 0.002, fee: 1 },
    { id: 'free', label: 'Free transfer', minShare: 0, fee: 0 },
  ],
  panicFee: 50,
  panicLabel: 'Panic buy',
  missedDayFee: 250,
  pastDays: 7,
  league: { maxMembers: 20, nameMaxLength: 30, displayNameMaxLength: 16, changesPerHour: 12 },
  notifications: { maxPerDay: 3, eveningReminderHour: 19, defaultPlayHour: 8, nudgesPerMatePerDay: 1 },
  storyCards: {
    min: 3,
    max: 5,
    priority: {
      'table-move': 90,
      'free-transfer': 85,
      'same-shout': 80,
      'great-minds': 78,
      'bargain': 70,
      'panic-buy': 65,
      'splashed': 60,
      'lone-wolf': 55,
      'on-a-run': 50,
    },
    runLength: 3,
  },
  reactions: ['🔥', '😂', '🤯', '👏', '🤡'],
  misses: {
    bigNameFame: 90,
    copy: {
      'late': {
        tag: 'Fax late',
        lines: [
          'The fax didn\'t arrive.',
          'Deadline missed. Paperwork still on the desk.',
          'The deal collapsed at the last minute.',
          'Sat in the car park until the window shut.',
          'Agent stopped answering the phone.',
        ],
      },
      'intern': {
        tag: 'Intern',
        lines: [
          'Let the intern do the deal. It was a disaster.',
          'Left it to the intern. The intern panicked.',
          'The intern signed his mate from five-a-side.',
          'Work experience kid had the chequebook.',
          'The intern faxed the wrong club.',
        ],
      },
      'wrong-job': {
        tag: 'Wrong job',
        lines: [
          'That\'s {picked}. The brief said {wanted}.',
          'Great CV. Wrong job.',
          'Unveiled at the press conference. Wrong job.',
        ],
      },
      'wrong-question': {
        tag: 'Mix-up',
        lines: [
          'Right name, wrong question. Try {question}.',
          'Great signing. For {question}.',
          'Filed under the wrong question. That was {question}.',
        ],
      },
      'big-name': {
        tag: 'Vanity',
        lines: [
          'Signed for the shirt sales.',
          'Big name, wrong brief.',
          'The marketing team loved it. Nobody else did.',
          'Bought the name on the back of the shirt.',
        ],
      },
      'flop': {
        tag: 'Flop',
        lines: [
          'Failed the medical.',
          'Signed off a highlights video.',
          'That transfer was way off target.',
          'Scouted on a video game.',
          'The agent\'s cousin, by the look of it.',
        ],
      },
      'joint-bid': {
        tag: 'Joint bid',
        lines: [
          'Same mistake as {mates}.',
          'Joint bid with {mates}. Joint flop.',
          '{mates} fell for it too.',
        ],
      },
    },
  },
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

const BAND_IDS: readonly string[] = DEFAULT_CONFIG.bands.map(band => band.id)

/**
 * Checks a config read from storage, laid over the defaults (see `mergeOver`). Throws with every problem, so a bad
 * edit in the admin is refused.
 */
export function parseConfig(value: unknown): GameConfig {
  const typed = typeProblems(value, {}, '')
  if (typed.length > 0)
    throw new Error(`Game config: ${typed.join('; ')}.`)
  const config = mergeOver(DEFAULT_CONFIG, value) as GameConfig
  const wrongTypes = typeProblems(config, DEFAULT_CONFIG, '')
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
    if (ids.some(id => !BAND_IDS.includes(id)) || new Set(ids).size !== ids.length)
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
  problems.push(...missConfigProblems(config))
  if (problems.length > 0)
    throw new Error(`Game config: ${problems.join('; ')}.`)
  return config
}
