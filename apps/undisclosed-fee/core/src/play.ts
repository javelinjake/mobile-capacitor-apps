import type { BandId, GameConfig, SigningBand } from './config'
import { compareNames } from './names'

// One player's game for one day, and the rules that move it on. Pure: every function takes the time it runs at.

/** Why a signing was a £50m panic buy: a wrong pick, the clock ran out, or the player let the intern sign (skipped). */
export type PanicReason = 'wrong' | 'timeout' | 'skip'

export interface Signing {
  index: number
  /** When the server showed the question. The answer clock runs from here. */
  servedAt: number
  /** When the answer arrived, or when the clock ran out for a timeout. Null while the question is open. */
  answeredAt: number | null
  /** The person picked, wrong ones included. Null for a timeout. */
  personId: string | null
  band: SigningBand | null
  fee: number | null
  /** The answer's share of players, for a valid answer. */
  share: number | null
  panic: PanicReason | null
}

export interface DayPlay {
  dayKey: string
  startedAt: number
  signings: Signing[]
}

export interface DayTotals {
  totalSpend: number
  panicBuys: number
  /** Answer time across the day, for tie-breaks. */
  totalTimeMs: number
  answered: number
  finished: boolean
}

export function answerWindowMs(config: GameConfig): number {
  return config.answerSeconds * 1000
}

/** The last moment an answer to a question served at `servedAt` still counts. */
export function answerDeadline(servedAt: number, config: GameConfig): number {
  return servedAt + answerWindowMs(config) + config.lateAllowanceMs
}

/** The band and fee for an answer given by `share` of players. */
export function feeForShare(share: number, config: GameConfig): { band: BandId, fee: number } {
  const band = config.bands.find(candidate => share >= candidate.minShare) ?? config.bands.at(-1)!
  return { band: band.id, fee: band.fee }
}

/** Every valid answer of a question with its band and fee, cheapest first, then by name. */
export function answerList<T extends { person: string, share: number }>(answers: readonly T[], config: GameConfig, nameOf: (personId: string) => string): Array<{ personId: string, name: string, band: BandId, fee: number }> {
  return answers
    .map(answer => ({ personId: answer.person, name: nameOf(answer.person), ...feeForShare(answer.share, config) }))
    .sort((a, b) => a.fee - b.fee || compareNames(a.name, b.name))
}

export function bandLabel(band: SigningBand, config: GameConfig): string {
  if (band === 'panic')
    return config.panicLabel
  return config.bands.find(candidate => candidate.id === band)?.label ?? band
}

/**
 * Scores one answer. A person who is not a valid answer, no person, or an answer after the deadline is a panic buy.
 * `validShares` maps each valid person to their share of players. `skipped` is a player who chose not to answer ("let
 * the intern sign"): the same panic buy with nobody signed, told apart from running out of time. A skip that arrives
 * after the deadline is a timeout, so it can never beat the clock.
 */
export function scoreAnswer(input: {
  signing: Signing
  personId: string | null
  answeredAt: number
  validShares: ReadonlyMap<string, number>
  config: GameConfig
  skipped?: boolean
}): Signing {
  const { signing, personId, answeredAt, validShares, config, skipped = false } = input
  const late = answeredAt > answerDeadline(signing.servedAt, config)
  if (skipped && personId === null && !late)
    return { ...signing, answeredAt, personId: null, band: 'panic', fee: config.panicFee, share: null, panic: 'skip' }
  if (late || personId === null) {
    return { ...signing, answeredAt: Math.min(answeredAt, signing.servedAt + answerWindowMs(config)), personId: late ? null : personId, band: 'panic', fee: config.panicFee, share: null, panic: 'timeout' }
  }
  const share = validShares.get(personId)
  if (share === undefined)
    return { ...signing, answeredAt, personId, band: 'panic', fee: config.panicFee, share: null, panic: 'wrong' }
  const { band, fee } = feeForShare(share, config)
  return { ...signing, answeredAt, personId, band, fee, share, panic: null }
}

/** The question still waiting for an answer, if one is open. */
export function openSigning(play: DayPlay): Signing | undefined {
  return play.signings.find(signing => signing.answeredAt === null)
}

/** The next question to serve, or null when every question has been served. */
export function nextIndex(play: DayPlay, config: GameConfig): number | null {
  const served = new Set(play.signings.map(signing => signing.index))
  for (let index = 0; index < config.questionsPerDay; index++) {
    if (!served.has(index))
      return index
  }
  return null
}

/**
 * Closes whatever time has closed: an open question past its deadline is a timeout, and after `gameDeadline` every
 * question not yet served is one too. Returns the same object when nothing changed.
 */
export function settle(play: DayPlay, now: number, gameDeadline: number, config: GameConfig): DayPlay {
  let changed = false
  const signings = play.signings.map((signing) => {
    if (signing.answeredAt === null && now > answerDeadline(signing.servedAt, config)) {
      changed = true
      return timeout(signing, signing.servedAt + answerWindowMs(config), config)
    }
    return signing
  })
  if (now > gameDeadline) {
    for (let index = nextIndex({ ...play, signings }, config); index !== null; index = nextIndex({ ...play, signings }, config)) {
      changed = true
      signings.push(timeout({ index, servedAt: gameDeadline, answeredAt: null, personId: null, band: null, fee: null, share: null, panic: null }, gameDeadline, config))
    }
  }
  if (!changed)
    return play
  return { ...play, signings: signings.sort((a, b) => a.index - b.index) }
}

function timeout(signing: Signing, at: number, config: GameConfig): Signing {
  return { ...signing, answeredAt: at, personId: null, band: 'panic', fee: config.panicFee, share: null, panic: 'timeout' }
}

export function dayTotals(play: DayPlay, config: GameConfig): DayTotals {
  let totalSpend = 0
  let panicBuys = 0
  let totalTimeMs = 0
  let answered = 0
  for (const signing of play.signings) {
    if (signing.answeredAt === null || signing.fee === null)
      continue
    answered += 1
    totalSpend += signing.fee
    if (signing.band === 'panic')
      panicBuys += 1
    totalTimeMs += Math.min(answerWindowMs(config), Math.max(0, signing.answeredAt - signing.servedAt))
  }
  return { totalSpend, panicBuys, totalTimeMs, answered, finished: answered >= config.questionsPerDay }
}

/** The most a day can cost: every question a panic buy. */
export function worstDay(config: GameConfig): number {
  return config.panicFee * config.questionsPerDay
}
