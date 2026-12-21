import { z } from 'zod'
import { rewardSchema } from './config-rewards'
import { FORMATION_IDS } from './positions'

// The crews' numbers, kept apart from `config.ts` so it stays under the size limit. `gameConfigSchema` uses them.
// The social layer (who can join, how big a crew is, how often a player may change crew), the clock the weekly crew
// games keep, and the two weekly modes: the Crew Clash (crew v crew) and the Super Computer Clash (crew v machine).
// Every number marked PLACEHOLDER is a first guess for the crew pacing run (`pnpm crew-pacing`) to tune.

const count = z.number().int().nonnegative()
const positive = z.number().positive()
const weekday = z.number().int().min(0).max(6)
const hour = z.number().int().min(0).max(23)
const CABINET_IDS = ['kick', 'keepy', 'pens', 'keeper', 'dribble'] as const

/**
 * The crew games' clock: kick-offs are set in local time (the UK to start) and turned into server time here, so
 * 20:00 stays 20:00 through the summer. `summerTime: 'eu'` is the UK and EU rule: an hour on from the last Sunday in
 * March to the last Sunday in October, at 01:00 UTC. `none` keeps the standard offset all year.
 */
const clockSchema = z.object({
  standardOffsetMinutes: z.number().int().min(-720).max(840),
  summerOffsetMinutes: z.number().int().min(-720).max(840),
  summerTime: z.enum(['eu', 'none']),
})

/** Crew v crew for a week. Weekdays count from Monday, 0, to Sunday, 6. */
const clashSchema = z.object({
  /** The days with a duel each, and when line-ups are revealed and kick off, in local time. */
  duelWeekdays: z.array(weekday).min(1),
  revealHour: hour,
  kickoffHour: hour,
  /** The days with an arcade contest, and how many of each crew's best scores count. */
  arcadeWeekdays: z.array(weekday),
  arcadeBest: z.number().int().min(1),
  /** Added to the per-member score of the crew that wins an arcade day. */
  arcadePoints: z.number().min(0),
  /** Full time, when the week is settled. */
  fullTimeWeekday: weekday,
  fullTimeHour: hour,
  /** Duel points. A crew's score is its points per duel, times the duel days played, plus arcade points. */
  winPoints: count,
  drawPoints: count,
  /** A duel whose player left the crew after the draw is a walkover: the other side wins it by this many goals. */
  walkoverGoals: z.number().int().min(1).default(3),
})

/** How Monday's pairing widens when no close match is free, step by step. */
const pairingSchema = z.object({
  /** Crews within this many members and this much strength are a close match... */
  closeMembers: count,
  closeRating: z.number().min(0),
  /** ...and the band then widens by these steps up to these limits, a wider match. */
  widestMembers: count,
  widestRating: z.number().min(0),
  ratingStep: positive,
  /** Whether a crew with no match plays a ghost crew (another crew's saved line-ups), then a house crew. */
  ghostCrews: z.boolean(),
  houseCrews: z.boolean(),
  /** How far either side of its opponent's strength a house crew member is rated. */
  houseSpread: z.number().min(0),
  /** A house crew member's arcade-day go, as a share of the top score out of 100: somewhere in this range. */
  houseArcadeLow: z.number().min(0).max(100).default(40),
  houseArcadeHigh: z.number().min(0).max(100).default(85),
})

/** One of the Super Computer's styles: its formation, a twist in what scores, and the arcade game it sets. */
const superStyleSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  formation: z.enum(FORMATION_IDS as [string, ...string[]]),
  goalPoints: count,
  winPoints: count,
  cabinet: z.enum(CABINET_IDS),
})

const superSchema = z.object({
  /** The one game: weekday and hour, local time. Members must have joined before `lockWeekday` (00:00) to play. */
  weekday,
  hour,
  lockWeekday: weekday,
  /** The Super Computer's rating at Mark I, and how much stronger each Mark is. PLACEHOLDER. */
  firstRating: positive,
  ratingStep: z.number().min(0),
  /** The line-up score a member needs to play, at Mark I and for each Mark on. PLACEHOLDER. */
  firstEntry: positive,
  entryStep: z.number().min(0),
  /** The points target at Mark I, and how much it grows each Mark (0.25 is +25%). PLACEHOLDER. */
  firstTarget: positive,
  targetGrowth: z.number().min(0),
  /** What each qualifier's one arcade go is worth at its game's top score; less in proportion. */
  arcadePoints: count,
  /** A crew with no Clash opponent gets this many extra attempts that week. */
  extraAttempts: count,
  /** The game settles this long after kick-off, so an arcade go begun before kick-off can finish and count. */
  settleMinutes: count.default(10),
  styles: z.array(superStyleSchema).min(1),
})

const chestsSchema = z.object({
  clashWin: z.array(rewardSchema),
  clashDraw: z.array(rewardSchema),
  clashLoss: z.array(rewardSchema),
  /** On top, for each duel a member wins. */
  perDuelWin: z.array(rewardSchema),
  /** Against a house or ghost crew the chest is this share of the full one (coins, gems and tokens). */
  houseShare: z.number().min(0).max(1),
  /** Beating the Super Computer, at Mark I; each Mark on pays `superGrowth` more (coins, gems and tokens). */
  superBeaten: z.array(rewardSchema),
  superGrowth: z.number().min(0),
})

/** One of the crew wall's set messages. There is no chat: members pick from these. */
const shoutSchema = z.object({ id: z.string().min(1), text: z.string().min(1).max(60) })

export const DEFAULT_SHOUTS = [
  { id: 'hello', text: 'Hello, crew!' },
  { id: 'welcome', text: 'Welcome to the crew!' },
  { id: 'luck', text: 'Good luck tonight!' },
  { id: 'lineup', text: 'Check your line-up before kick-off.' },
  { id: 'arcade', text: 'Arcade day: play your go!' },
  { id: 'super', text: 'Train up for the Super Computer!' },
  { id: 'played', text: 'Well played, everyone!' },
  { id: 'unlucky', text: 'Unlucky. Next week!' },
  { id: 'thanks', text: 'Thanks, crew!' },
]

export const DEFAULT_SUPER_STYLES = [
  { id: 'wall', label: 'Plays Wall: deep, and every goal past it is worth more', formation: '3-1', goalPoints: 14, winPoints: 40, cabinet: 'keeper' },
  { id: 'blitz', label: 'Plays Blitz: all out attack, so wins are worth more', formation: '1-1-2', goalPoints: 8, winPoints: 70, cabinet: 'kick' },
  { id: 'diamond', label: 'Plays Diamond: balanced, nothing given away', formation: '1-2-1', goalPoints: 10, winPoints: 50, cabinet: 'pens' },
  { id: 'box', label: 'Plays Box: two up, two back, and it never tires', formation: '2-2', goalPoints: 10, winPoints: 50, cabinet: 'dribble' },
] as const

export const DEFAULT_CREWS = {
  // League 3: about day 5 for a typical player (`pnpm pacing`), inside the first week, where most players decide.
  unlockTier: 3,
  minClubHours: 24,
  maxMembers: 20,
  maxOfficers: 2,
  minMembers: 3,
  nameMin: 3,
  nameMax: 20,
  mottoMax: 60,
  maxRequests: 20,
  shouts: [...DEFAULT_SHOUTS],
  wallSize: 30,
  shoutGapMinutes: 5,
  goStartSeconds: 60,
  clock: { standardOffsetMinutes: 0, summerOffsetMinutes: 60, summerTime: 'eu' as const },
  // From the crew pacing run: weeks between real crews end a median 1.2 points apart on duels, so an arcade day worth
  // 2 changed the result in about half of them. Worth 0.5, it changes about one in four: it matters in a close week.
  clash: { duelWeekdays: [0, 1, 2, 3, 4, 5], revealHour: 18, kickoffHour: 20, arcadeWeekdays: [2, 5], arcadeBest: 10, arcadePoints: 0.5, fullTimeWeekday: 6, fullTimeHour: 20, winPoints: 3, drawPoints: 1, walkoverGoals: 3 },
  pairing: { closeMembers: 3, closeRating: 4, widestMembers: 6, widestRating: 10, ratingStep: 2, ghostCrews: true, houseCrews: true, houseSpread: 5, houseArcadeLow: 40, houseArcadeHigh: 85 },
  // From the crew pacing run (`pnpm crew-pacing`), with crews from League 3: an entry of 90 lets nine in ten members play
  // in their first week (95 left one in five out) and seven in ten crews beat Mk I; crews then climb about a Mark a
  // week while their squads grow, and meet a wall around Mk VII to VIII, where line-ups stop growing (near 135,
  // chemistry and album included) and the entry rating starts to leave members out.
  super: { weekday: 5, hour: 19, lockWeekday: 4, firstRating: 96, ratingStep: 4, firstEntry: 90, entryStep: 5, firstTarget: 280, targetGrowth: 0.15, arcadePoints: 30, extraAttempts: 1, settleMinutes: 10, styles: [...DEFAULT_SUPER_STYLES] },
  chests: {
    clashWin: [{ kind: 'coins' as const, amount: 3000 }, { kind: 'gems' as const, amount: 25 }, { kind: 'packs' as const, amount: 1 }],
    clashDraw: [{ kind: 'coins' as const, amount: 2000 }, { kind: 'gems' as const, amount: 15 }],
    clashLoss: [{ kind: 'coins' as const, amount: 1200 }, { kind: 'gems' as const, amount: 10 }],
    perDuelWin: [{ kind: 'coins' as const, amount: 150 }],
    houseShare: 0.8,
    superBeaten: [{ kind: 'coins' as const, amount: 2500 }, { kind: 'gems' as const, amount: 20 }, { kind: 'starPacks' as const, amount: 1 }],
    superGrowth: 0.15,
  },
  treasury: {
    giveMin: 1000,
    // PLACEHOLDER. Each level makes the coins in every crew chest bigger, for everyone in the crew.
    levels: [{ coins: 250_000, chestBonus: 0.25 }, { coins: 1_000_000, chestBonus: 0.5 }, { coins: 3_000_000, chestBonus: 1 }],
  },
}

export const crewsSchema = z.object({
  /** The tier a club must reach to use crews: 3 is League 3 (tier 1 is League 5). */
  unlockTier: z.number().int().min(1),
  /** How old a club must be to join or make a crew, so a throwaway account cannot join to spoil one. */
  minClubHours: count.default(DEFAULT_CREWS.minClubHours),
  /** Members a crew holds at most, leader included. */
  maxMembers: z.number().int().min(2),
  /** Officers beside the leader. */
  maxOfficers: count,
  /** Members a crew needs to take part in a week's games. PLACEHOLDER: 3 at launch, 5 once crews are many. */
  minMembers: z.number().int().min(1),
  /** Length of a crew's name, after trimming. */
  nameMin: z.number().int().min(1),
  nameMax: z.number().int().min(1),
  mottoMax: count,
  /** Open requests a crew keeps at once; the oldest make way. */
  maxRequests: z.number().int().min(1),
  /** The wall's set messages, how many it keeps, and how often one player may post. */
  shouts: z.array(shoutSchema).min(1).default(DEFAULT_CREWS.shouts),
  wallSize: z.number().int().min(1).default(DEFAULT_CREWS.wallSize),
  shoutGapMinutes: count.default(DEFAULT_CREWS.shoutGapMinutes),
  /**
   * A crew arcade go (the Super Computer's, a Clash arcade day's) is played as soon as it starts: one that ends more
   * than this many seconds beyond the play's own length after it began counts 0, so a go cannot be left and replayed.
   */
  goStartSeconds: z.number().int().min(10).default(DEFAULT_CREWS.goStartSeconds),
  clock: clockSchema.default(DEFAULT_CREWS.clock),
  clash: clashSchema.default(DEFAULT_CREWS.clash),
  pairing: pairingSchema.default(DEFAULT_CREWS.pairing),
  super: superSchema.default(DEFAULT_CREWS.super),
  chests: chestsSchema.default(DEFAULT_CREWS.chests),
  /**
   * The crew treasury: members give coins (at least `giveMin` at a time), and every level the total reaches makes the
   * coins in the crew's chests (Super Computer and Clash) bigger by `chestBonus`. Coins given are spent for good.
   */
  treasury: z.object({
    giveMin: z.number().int().positive(),
    levels: z.array(z.object({ coins: z.number().int().positive(), chestBonus: z.number().min(0) })),
  }).default(DEFAULT_CREWS.treasury),
}).default(DEFAULT_CREWS)

export type CrewsConfig = z.infer<typeof crewsSchema>
export type CrewClock = z.infer<typeof clockSchema>
export type SuperStyle = z.infer<typeof superStyleSchema>
