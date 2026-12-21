import { z } from 'zod'

// Matchday, highlights and club legacy: the switches that turn each part on and off, and its numbers. Every part can be
// switched off without changing a settled result or taking away anything earned; a switched-off part is simply not
// offered. Each field has its own default, so a config saved before a field was added stays valid.

const count = z.number().int().nonnegative()

export const PROJECT_IDS = ['banner', 'plaque', 'flags', 'cabinet', 'mural', 'hallOfFame', 'monument', 'heritage'] as const
export type ProjectId = (typeof PROJECT_IDS)[number]
/** What a project can commemorate: a promotion, a title, a cup, a footballer, or the club itself (its founding and anniversaries). */
export const HONOUR_KINDS = ['promotion', 'title', 'cup', 'player', 'club'] as const
export type HonourKind = (typeof HONOUR_KINDS)[number]

const DEFAULT_PROJECTS = [
  { id: 'banner', name: 'Supporters\' banner', coins: 25_000, hours: 2, honours: ['promotion', 'title', 'cup', 'player', 'club'], shows: 'A new banner behind the goal' },
  { id: 'plaque', name: 'Commemorative plaque', coins: 50_000, hours: 4, honours: ['promotion', 'title', 'cup'], shows: 'A plaque at the gates, for good' },
  { id: 'flags', name: 'Club flag collection', coins: 75_000, hours: 6, honours: ['club', 'promotion'], shows: 'Flags round the ground' },
  { id: 'cabinet', name: 'Trophy cabinet extension', coins: 100_000, hours: 12, honours: ['title', 'cup'], shows: 'A display for one trophy' },
  { id: 'mural', name: 'Club mural', coins: 150_000, hours: 18, honours: ['player', 'title'], shows: 'Artwork on a stand wall' },
  { id: 'hallOfFame', name: 'Hall of Fame display', coins: 250_000, hours: 24, honours: ['player'], shows: 'An honoured footballer at the ground' },
  { id: 'monument', name: 'Champions\' monument', coins: 400_000, hours: 48, honours: ['title'], shows: 'A monument to a title' },
  { id: 'heritage', name: 'Stadium heritage renovation', coins: 500_000, hours: 72, honours: ['club'], shows: 'The ground in heritage colours' },
] satisfies Array<{ id: ProjectId, name: string, coins: number, hours: number, honours: HonourKind[], shows: string }>
const on = (value: boolean) => z.boolean().default(value)

export const matchdaySchema = z.object({
  switches: z.object({
    /** Save a report of every match (the server keeps them whether or not anything shows them yet). */
    reports: on(true),
    /** Offer a chance's replay where its variation is drawn. */
    replays: on(true),
    /** The full-time screen: the featured highlight, the explanation and the next step. */
    fullTime: on(true),
    /** Draw the whole variation library rather than the first scenes only. */
    library: on(true),
    /** The match history and favourites. */
    history: on(true),
    /** Player careers, milestones and special shirts. */
    careers: on(true),
    /** Asking for a specific footballer. */
    recruitment: on(true),
    /** Repeatable club projects. */
    projects: on(true),
  }).prefault({}),
  nominees: z.number().int().positive().default(3),
  winners: z.number().int().positive().default(12),
  history: z.object({
    /** Full reports kept, newest first, besides the favourites. */
    keep: z.number().int().min(1).default(60),
    /** Favourites kept outside `keep`, for good. */
    favourites: count.default(10),
  }).prefault({}),
  /** Career milestones: each count at which a footballer's record is marked, by statistic. */
  milestones: z.object({
    apps: z.array(z.number().int().positive()).default([10, 25, 50, 100, 250, 500, 1000]),
    goals: z.array(z.number().int().positive()).default([10, 25, 50, 100, 250, 500]),
    saves: z.array(z.number().int().positive()).default([10, 25, 50, 100, 250, 500]),
    cleanSheets: z.array(z.number().int().positive()).default([10, 25, 50, 100, 250]),
    trophies: z.array(z.number().int().positive()).default([1, 3, 5, 10]),
  }).prefault({}),
  /** What each special shirt asks of a fully developed footballer, besides being fully developed (gold trim). */
  shirts: z.object({
    century: z.number().int().positive().default(100),
    goalscorer: z.number().int().positive().default(50),
    keeper: z.number().int().positive().default(50),
    champions: z.number().int().positive().default(1),
    legend: z.number().int().positive().default(500),
  }).prefault({}),
  /**
   * Club projects: things to build at the ground once every stand is built in full, each commemorating something the
   * club has done. Nothing in them helps a match, a footballer, energy or income. PLACEHOLDERS for the economy run.
   */
  projects: z.object({
    list: z.array(z.object({
      id: z.enum(PROJECT_IDS),
      name: z.string().min(1),
      /** Coins for the first edition. */
      coins: z.number().int().positive(),
      /** Hours to build. */
      hours: z.number().nonnegative(),
      /** What it can commemorate. */
      honours: z.array(z.enum(HONOUR_KINDS)).min(1),
      /** What the finished project looks like at the ground. */
      shows: z.string(),
    })).default(() => DEFAULT_PROJECTS),
    /** Each further edition of a project costs this many times the last, up to `maxMultiple` times the first. */
    growth: z.number().min(1).default(1.5),
    maxMultiple: z.number().min(1).default(4),
    /** Appearances that make a footballer worth commemorating. */
    playerApps: z.number().int().positive().default(50),
    /** Club matches that are anniversaries worth commemorating. */
    anniversaries: z.array(z.number().int().positive()).default([100, 250, 500, 1000, 2500, 5000]),
  }).prefault({}),
})

export type MatchdayConfig = z.infer<typeof matchdaySchema>
export const DEFAULT_MATCHDAY: MatchdayConfig = matchdaySchema.parse({})
