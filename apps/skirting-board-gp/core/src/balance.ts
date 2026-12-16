import { z } from 'zod'

/**
 * Every number the economy runs on. The defaults are the supplied v1 balance (`balance.json` in the handoff), written
 * out with names; the pure functions read only this, so a rebalance is a change here and in the tests, never in code.
 */
export type UpgradeId = 'motor' | 'sponsor' | 'track'
export type ProjectId = 'launch' | 'draft' | 'sponsor_plus'

export const UPGRADE_IDS: readonly UpgradeId[] = ['motor', 'sponsor', 'track']
export const PROJECT_IDS: readonly ProjectId[] = ['launch', 'draft', 'sponsor_plus']

const count = z.number().int().nonnegative()
const positive = z.number().int().positive()

const gateSchema = z.object({
  /** Team laps this run to reach it, before the house multiplier. */
  laps: count,
  /** The field size it brings. Later gates never remove a car. */
  field: positive,
  /** The room or module it opens: `bedroom`, `flyover`, `hallway`, ... The last gate is Moving Day. */
  id: z.string().min(1),
})

const upgradeSchema = z.object({
  /** Price of the first level. */
  base: positive,
  /** Each level's price is the last one × this / 100, rounded half up. */
  growthPercent: z.number().int().min(100),
  cap: positive,
  /** Team laps this run before it can be bought. */
  unlockLaps: count,
})

const projectSchema = z.object({
  /** A rank costs `base` + the current rank, in blueprints. */
  base: positive,
  cap: positive,
})

export const balanceSchema = z.object({
  version: positive,
  /** Work units in one lap. Each millisecond a car adds its rate. */
  lapWork: positive,
  /** The most time away that is paid on return. */
  awayCapMs: positive,
  /** The most foreground time one settlement accepts (a guard, not a rule a player meets). */
  foregroundCapMs: positive,
  /** Work a new car waits in the pit lane, per slot number, so a group does not leave as one. */
  pitStagger: positive,
  maxField: positive,
  pace: z.object({
    /** Rate multiplier for even slots (sprinters) and odd slots (cruisers). */
    sprinter: positive,
    cruiser: positive,
    /** Pace points before upgrades; motor and slipstream research add to it. */
    basePoints: positive,
    motorPoints: count,
    draftPoints: count,
  }),
  pay: z.object({
    /** Credits a lap before the track and blueprint factors: base + sponsor levels + partner ranks. */
    baseCredits: positive,
    sponsorCredits: count,
    partnerCredits: count,
    /** The track factor in tenths: base, plus this per track level. */
    trackTenths: positive,
    trackTenthsPerLevel: count,
    /** The blueprint factor in tenths: base, plus this per blueprint ever earned, up to `blueprintCap` blueprints. */
    blueprintTenths: positive,
    blueprintTenthsEach: count,
    blueprintCap: count,
    /** A flat bonus a lap once the player has moved house. */
    movedFlat: count,
  }),
  gates: z.array(gateSchema).min(2),
  upgrades: z.object({ motor: upgradeSchema, sponsor: upgradeSchema, track: upgradeSchema }),
  research: z.object({ launch: projectSchema, draft: projectSchema, sponsor_plus: projectSchema }),
  moving: z.object({
    /** The most blueprints one move pays. n blueprints need n² × the Moving Day gate. */
    maxAward: positive,
    /** Later gates are multiplied by the house number, up to this. */
    houseMultiplierCap: positive,
    /** Gates at or below this many laps never scale with the house. */
    fixedGateLaps: count,
    /** The most cars a house can start with from moves and Launch bays. */
    startFieldCap: positive,
    /** The gate whose laps show Moving Day as a preview, well before a move pays. */
    previewGate: z.string(),
  }),
}).superRefine((balance, context) => {
  const { gates } = balance
  if (gates[0]!.laps !== 0)
    context.addIssue({ code: 'custom', message: 'The first gate is at 0 laps.', path: ['gates', 0, 'laps'] })
  gates.forEach((gate, index) => {
    if (gate.field > balance.maxField)
      context.addIssue({ code: 'custom', message: `A gate cannot bring more than ${balance.maxField} cars.`, path: ['gates', index, 'field'] })
    const before = gates[index - 1]
    if (before && (gate.laps <= before.laps || gate.field < before.field))
      context.addIssue({ code: 'custom', message: 'Gates go up in laps, and never take a car away.', path: ['gates', index] })
  })
  if (!gates.some(gate => gate.id === balance.moving.previewGate))
    context.addIssue({ code: 'custom', message: 'The Moving Day preview opens at one of the gates.', path: ['moving', 'previewGate'] })
  if (balance.moving.startFieldCap > balance.maxField)
    context.addIssue({ code: 'custom', message: 'The starting field cannot be larger than the most cars.', path: ['moving', 'startFieldCap'] })
})

export type Balance = z.infer<typeof balanceSchema>

/** Validates balance data before use: the economy accepts only a parsed balance. */
export function parseBalance(raw: unknown): Balance {
  return balanceSchema.parse(raw)
}

/** The supplied v1 balance. Changing a number here changes every test that pins it: update both. */
export const DEFAULT_BALANCE: Balance = parseBalance({
  version: 1,
  lapWork: 3_600_000,
  awayCapMs: 86_400_000,
  foregroundCapMs: 604_800_000,
  pitStagger: 170_000,
  maxField: 20,
  pace: { sprinter: 3, cruiser: 2, basePoints: 100, motorPoints: 5, draftPoints: 10 },
  pay: {
    baseCredits: 3,
    sponsorCredits: 1,
    partnerCredits: 2,
    trackTenths: 10,
    trackTenthsPerLevel: 4,
    blueprintTenths: 10,
    blueprintTenthsEach: 1,
    blueprintCap: 100,
    movedFlat: 1,
  },
  gates: [
    { laps: 0, field: 1, id: 'bedroom' },
    { laps: 2, field: 2, id: 'duel' },
    { laps: 10, field: 4, id: 'flyover' },
    { laps: 50, field: 6, id: 'hallway' },
    { laps: 100, field: 8, id: 'study' },
    { laps: 200, field: 10, id: 'lounge' },
    { laps: 350, field: 14, id: 'kitchen' },
    { laps: 500, field: 16, id: 'stairs' },
    { laps: 750, field: 18, id: 'garage' },
    { laps: 1000, field: 20, id: 'garden' },
    { laps: 1500, field: 20, id: 'moving_day' },
  ],
  upgrades: {
    motor: { base: 6, growthPercent: 145, cap: 20, unlockLaps: 0 },
    sponsor: { base: 12, growthPercent: 150, cap: 20, unlockLaps: 2 },
    track: { base: 45, growthPercent: 165, cap: 12, unlockLaps: 10 },
  },
  research: {
    launch: { base: 1, cap: 3 },
    draft: { base: 2, cap: 4 },
    sponsor_plus: { base: 1, cap: 5 },
  },
  moving: { maxAward: 5, houseMultiplierCap: 10, fixedGateLaps: 10, startFieldCap: 5, previewGate: 'stairs' },
})
