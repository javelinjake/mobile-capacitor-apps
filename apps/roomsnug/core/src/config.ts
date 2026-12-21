import type { BootConfig } from './games/boot/config'
import type { ClaimConfig } from './games/claim/config'
import type { LostConfig } from './games/lost/config'
import type { MinuteConfig } from './games/minute/config'
import type { NormalConfig } from './games/normal/config'
import type { PictureConfig } from './games/picture/config'
import type { RoastieConfig } from './games/roastie/config'
import type { SoundsConfig } from './games/sounds/config'
import type { TeaConfig } from './games/tea/config'
import type { WaitConfig } from './games/wait/config'
import { BOOT_CONFIG, bootConfigProblems } from './games/boot/config'
import { CLAIM_CONFIG, claimConfigProblems } from './games/claim/config'
import { LOST_CONFIG, lostConfigProblems } from './games/lost/config'
import { MINUTE_CONFIG, minuteConfigProblems } from './games/minute/config'
import { NORMAL_CONFIG, normalConfigProblems } from './games/normal/config'
import { PICTURE_CONFIG, pictureConfigProblems } from './games/picture/config'
import { ROASTIE_CONFIG, roastieConfigProblems } from './games/roastie/config'
import { SOUNDS_CONFIG, soundsConfigProblems } from './games/sounds/config'
import { TEA_CONFIG, teaConfigProblems } from './games/tea/config'
import { WAIT_CONFIG, waitConfigProblems } from './games/wait/config'

/**
 * Every number the game uses. Nothing in the rules hard-codes a time, a score or a limit: it comes from here, so a
 * change of balance is a config change, and the room server, the app and the tests always agree.
 */
export interface GameConfig {
  version: number
  room: {
    minPlayers: number
    maxPlayers: number
    /** How many counter icons there are. An icon is held by one player at a time. */
    icons: number
    /** How many counter colours there are. Any number of players may share one. */
    colors: number
    nameMaxLength: number
    /** A closed socket, or no ping for this long, marks a player away. */
    awayAfterMs: number
    /** A host away this long loses host rights to the player connected longest. */
    hostPromoteAfterMs: number
    /** A room ends this long after its last activity. */
    idleEndMs: number
    /** A room ends this long after it was made, whatever happens in it. */
    maxLifeMs: number
    /** This many different reporters hide a name or drawing for the whole room. */
    reportsToHideForAll: number
    /** "Extra time" multiplies every timer by this. */
    extraTimeFactor: number
    /** The "how to play" card before each game. */
    introMs: number
    /** How far ahead a timed reveal is scheduled, so every phone shows it at the same moment. */
    leadMs: number
  }
  quiz: {
    questionsPerGame: number
    answerMs: number
    revealMs: number
    maxPoints: number
    minPoints: number
    /** Points lost for each step of time. */
    pointsStep: number
    stepEveryMs: number
    /** A client's own timing is believed when it is at most this much quicker than the server saw (a slow network). */
    clientEarlyAllowanceMs: number
    /** ...and at most this much slower (clock sync error). Outside both, the server's own arrival time is used. */
    clientLateAllowanceMs: number
    /** Total answer time is rounded to this before it breaks a tie. */
    tieTimeRoundMs: number
    topCount: number
    /** Manual pace: the reveal waits for the host. If the host goes quiet it moves on after this long. */
    manualIdleMs: number
  }
  doodle: {
    minPlayers: number
    maxTurns: number
    turnMs: number
    /** The prompt shown full screen before each turn, so every phone starts drawing together. */
    promptMs: number
    /** After the deadline the server waits this long for the phones' automatic submits before moving on. */
    submitGraceMs: number
    /** How long each finished chain is shown. */
    revealMs: number
    voteMs: number
    /** The awards every theme has. The theme names one more. */
    awards: string[]
    grid: { width: number, height: number }
    pens: number
    widths: number
    maxStrokes: number
    maxPoints: number
    maxBytes: number
    /** Ramer-Douglas-Peucker tolerance, in grid units. */
    simplifyTolerance: number
  }
  penalties: {
    kicksEach: number
    kickMs: number
    /** How long the goal-or-saved result is shown before the next kick. */
    resolveMs: number
    suddenDeathRounds: number
    /** The shorter clock for a sudden-death kick, where the shooter and keeper pick only a column. */
    suddenDeathKickMs: number
    columns: number
    rows: number
  }
  roastie: RoastieConfig
  wait: WaitConfig
  minute: MinuteConfig
  sounds: SoundsConfig
  normal: NormalConfig
  picture: PictureConfig
  claim: ClaimConfig
  boot: BootConfig
  tea: TeaConfig
  lost: LostConfig
  /** Room points for each finishing place (first, second, ...). The last value is what everyone further down gets. */
  leaderboard: {
    points: number[]
  }
  limits: {
    messagesPerSecond: number
    messageBytes: number
    drawingBytes: number
    pingEveryMs: number
    clockSamples: number
  }
  codes: {
    /** Consonants only, so a code cannot spell a word. */
    alphabet: string
    length: number
  }
}

export const DEFAULT_CONFIG: GameConfig = {
  version: 1,
  room: {
    minPlayers: 2,
    maxPlayers: 12,
    icons: 12,
    colors: 12,
    nameMaxLength: 12,
    awayAfterMs: 15_000,
    hostPromoteAfterMs: 30_000,
    idleEndMs: 2 * 60 * 60 * 1000,
    maxLifeMs: 24 * 60 * 60 * 1000,
    reportsToHideForAll: 2,
    extraTimeFactor: 1.5,
    introMs: 5_000,
    leadMs: 700,
  },
  quiz: {
    questionsPerGame: 10,
    answerMs: 20_000,
    revealMs: 6_000,
    maxPoints: 100,
    minPoints: 50,
    pointsStep: 10,
    stepEveryMs: 2_000,
    clientEarlyAllowanceMs: 2_000,
    clientLateAllowanceMs: 150,
    tieTimeRoundMs: 100,
    topCount: 3,
    manualIdleMs: 60_000,
  },
  doodle: {
    minPlayers: 3,
    maxTurns: 6,
    turnMs: 8_000,
    promptMs: 2_000,
    submitGraceMs: 1_500,
    revealMs: 6_000,
    voteMs: 60_000,
    awards: ['Funniest', 'Best teamwork'],
    grid: { width: 1000, height: 900 },
    pens: 8,
    widths: 3,
    maxStrokes: 300,
    maxPoints: 4_000,
    maxBytes: 32 * 1024,
    simplifyTolerance: 2,
  },
  penalties: {
    kicksEach: 5,
    kickMs: 10_000,
    resolveMs: 3_500,
    suddenDeathRounds: 3,
    suddenDeathKickMs: 6_000,
    columns: 3,
    rows: 2,
  },
  roastie: ROASTIE_CONFIG,
  wait: WAIT_CONFIG,
  minute: MINUTE_CONFIG,
  sounds: SOUNDS_CONFIG,
  normal: NORMAL_CONFIG,
  picture: PICTURE_CONFIG,
  claim: CLAIM_CONFIG,
  boot: BOOT_CONFIG,
  tea: TEA_CONFIG,
  lost: LOST_CONFIG,
  leaderboard: {
    points: [100, 70, 50, 40, 30, 25, 20, 15, 10],
  },
  limits: {
    messagesPerSecond: 20,
    messageBytes: 16 * 1024,
    drawingBytes: 32 * 1024,
    pingEveryMs: 10_000,
    clockSamples: 8,
  },
  codes: {
    alphabet: 'BCDFGHJKLMNPQRSTVWXZ',
    length: 5,
  },
}

/** What is wrong with a config, in words. An empty list means it can be used. */
export function configProblems(config: GameConfig): string[] {
  const problems: string[] = []
  const positive = (name: string, value: number) => {
    if (!(Number.isFinite(value) && value > 0))
      problems.push(`${name} must be a positive number`)
  }
  positive('room.maxPlayers', config.room.maxPlayers)
  positive('room.awayAfterMs', config.room.awayAfterMs)
  positive('room.introMs', config.room.introMs)
  positive('quiz.questionsPerGame', config.quiz.questionsPerGame)
  positive('quiz.answerMs', config.quiz.answerMs)
  positive('quiz.stepEveryMs', config.quiz.stepEveryMs)
  positive('doodle.turnMs', config.doodle.turnMs)
  positive('doodle.promptMs', config.doodle.promptMs)
  positive('doodle.voteMs', config.doodle.voteMs)
  positive('penalties.kicksEach', config.penalties.kicksEach)
  positive('penalties.kickMs', config.penalties.kickMs)
  positive('penalties.suddenDeathKickMs', config.penalties.suddenDeathKickMs)
  positive('quiz.manualIdleMs', config.quiz.manualIdleMs)
  if (config.room.maxPlayers > config.room.icons)
    problems.push('room.icons must cover every seat: icons are unique in a room')
  if (config.leaderboard.points.length < 1)
    problems.push('leaderboard.points needs at least one value')
  if (config.room.minPlayers < 2)
    problems.push('room.minPlayers must be at least 2')
  if (config.room.maxPlayers < config.room.minPlayers)
    problems.push('room.maxPlayers must not be below room.minPlayers')
  if (config.room.extraTimeFactor < 1)
    problems.push('room.extraTimeFactor must be 1 or more')
  if (config.quiz.minPoints > config.quiz.maxPoints)
    problems.push('quiz.minPoints must not be above quiz.maxPoints')
  if (config.doodle.minPlayers < 3)
    problems.push('doodle.minPlayers must be at least 3 (nobody may vote for the chain they started)')
  if (config.doodle.pens < 1 || config.doodle.widths < 1)
    problems.push('doodle needs at least one pen and one width')
  if (config.penalties.columns * config.penalties.rows < 2)
    problems.push('penalties needs at least two zones')
  if (new Set(config.codes.alphabet).size !== config.codes.alphabet.length || /[AEIOUY]/i.test(config.codes.alphabet))
    problems.push('codes.alphabet must be distinct consonants')
  if (config.codes.length < 4)
    problems.push('codes.length must be at least 4')
  problems.push(...roastieConfigProblems(config.roastie), ...waitConfigProblems(config.wait), ...minuteConfigProblems(config.minute), ...soundsConfigProblems(config.sounds), ...normalConfigProblems(config.normal), ...pictureConfigProblems(config.picture), ...claimConfigProblems(config.claim), ...bootConfigProblems(config.boot), ...teaConfigProblems(config.tea), ...lostConfigProblems(config.lost))
  return problems
}

/** A duration with the room's "Extra time" setting applied. */
export function timed(baseMs: number, extraTime: boolean, config: GameConfig): number {
  return extraTime ? Math.round(baseMs * config.room.extraTimeFactor) : baseMs
}
