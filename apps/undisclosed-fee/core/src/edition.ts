import type { GameConfig } from './config'

// An edition is Undisclosed Fee for one sport: what its questions are about, who can be an answer, and the defaults
// for every number and joke. The rules take one wherever they need a sport; the editions themselves are in
// `editions/`, each imported by its own path.

export interface EditionTopic {
  id: string
  /** As a heading: "Premier League". */
  label: string
}

/** Who can be an answer: a player, a manager, a team, a circuit. */
export interface EditionRole {
  /** Stored on people and questions. */
  id: string
  /** As a heading: "Team boss". */
  label: string
  /** In a sentence, without "a": "team boss". */
  singular: string
  /** In a sentence: "team bosses". */
  plural: string
  /**
   * Said in full when a story card names one ("three of you said Red Bull"), using the first alias if any ("Monza"),
   * where people are cut to a surname ("Hamilton"). For answers whose last word means nothing alone: teams, circuits.
   */
  sayWhole?: boolean
}

/**
 * The sport's own words outside the config: what the app says before a first game, and what the server says in a
 * push. Each is a line with `{name}`-style gaps (`fillGaps`). What an admin may reword day to day (band labels, miss
 * jokes, story cards) is in the config instead.
 */
export interface EditionCopy {
  screens: {
    /** Above the logo on the first screen. */
    tagline: string
    /** `{count}` ("Five"), `{dearest}` (the dearest band's fee), `{cheapest}` (the cheapest band's label, lower case). */
    pitch: string
    /** The profile's count of answers in the cheapest band. */
    cheapestStat: string
    /** Lines under About in Settings: where the facts come from, and that the app is unofficial. */
    credits?: string[]
  }
  push: {
    /** `{name}`, `{fee}`: the first mate in a league has played. */
    matePlayed: string
    /** `{name}`, `{what}` (one of the two below), `{question}`. */
    teaser: string
    teaserFree: string
    teaserSteal: string
    lastOneIn: string
    /** `{name}`, `{fee}`: someone has beaten the leader. */
    knockedOffTop: string
    /** `{winners}`, `{verb}` ("wins" or "share"): everyone in a league has played. */
    fullTime: string
    /** As `fullTime`, with `{name}` and `{fee}` for the biggest spender when they did not win. */
    fullTimeSpent: string
    todaysFive: string
    /** `{left}` ("An hour", "3 hours"), `{fee}` (what a missed day costs). */
    eveningReminder: string
    /** `{winners}`, `{verb}`, `{league}`. */
    weeklyResult: string
    /** `{name}`. */
    nudge: string
    answerAcceptedTitle: string
    /** `{question}`, `{fee}` (the new total). */
    answerAccepted: string
  }
}

export interface Edition {
  id: string
  topics: EditionTopic[]
  roles: EditionRole[]
  /** Used until an admin saves a config, and laid under whatever they save. */
  config: GameConfig
  copy: EditionCopy
}

/** Fills the `{gaps}` of a line. A gap with no value given is left as written, so a typo shows. */
export function fillGaps(line: string, values: Record<string, string | number | null | undefined>): string {
  return line.replace(/\{(\w+)\}/g, (gap, key: string) => (key in values ? String(values[key] ?? '') : gap))
}

export const ANY_ROLE = 'any'

export function topicIds(edition: Pick<Edition, 'topics'>): string[] {
  return edition.topics.map(topic => topic.id)
}

export function roleIds(edition: Pick<Edition, 'roles'>): string[] {
  return edition.roles.map(role => role.id)
}

/** A role in a sentence, with its article: "a team boss", "an engineer". An unknown id is said as it is. */
export function aRole(roles: ReadonlyArray<Pick<EditionRole, 'id' | 'singular'>>, id: string): string {
  const word = roles.find(role => role.id === id)?.singular ?? id
  return `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`
}

/** A topic's heading, or its id when the edition has since dropped it (an old question keeps its topic). */
export function topicLabel(edition: Pick<Edition, 'topics'>, id: string): string {
  return edition.topics.find(topic => topic.id === id)?.label ?? id
}
