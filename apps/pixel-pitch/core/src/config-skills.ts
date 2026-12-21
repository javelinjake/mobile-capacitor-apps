import { z } from 'zod'

/**
 * Skills. Every footballer has one, fixed: it unlocks when their card reaches `unlockStars` and gets stronger at each
 * star after (levels 1, 2 and 3). It is what merging past a 99 rating gives. `values[level − 1]` is the size of the
 * effect; what it means depends on the skill (see each one). One skill twice in a line-up counts once, at the better
 * level. PLACEHOLDER values, to tune with the pacing report.
 */
export const SKILL_IDS = ['shotStopper', 'sweeper', 'wall', 'overlap', 'playmaker', 'engine', 'poacher', 'clinical', 'captain', 'bigGame', 'arcadeAce', 'crowdFavourite'] as const
export type SkillId = (typeof SKILL_IDS)[number]

const level3 = z.tuple([z.number().nonnegative(), z.number().nonnegative(), z.number().nonnegative()])

export const skillDefSchema = z.object({
  name: z.string().min(1),
  /** Who can have it: a position, or 'any'. */
  positions: z.array(z.enum(['GK', 'DEF', 'MID', 'FWD', 'any'])).min(1),
  /** The effect at levels 1, 2 and 3. */
  values: level3,
  /** One line for the card: {v} becomes the level's value, as a percentage or a number. */
  text: z.string().min(1),
})
export type SkillDef = z.infer<typeof skillDefSchema>

export const DEFAULT_SKILL_DEFS: Record<SkillId, SkillDef> = {
  // The rival's expected goals × (1 − v).
  shotStopper: { name: 'Shot stopper', positions: ['GK'], values: [0.03, 0.05, 0.08], text: 'Rivals expect {v} fewer goals' },
  // The slot adds v × its score to the team's attack.
  sweeper: { name: 'Sweeper', positions: ['GK'], values: [0.1, 0.2, 0.3], text: 'Adds {v} of his score to attack' },
  // The rival's expected goals × (1 − v).
  wall: { name: 'Wall', positions: ['DEF'], values: [0.02, 0.04, 0.06], text: 'Rivals expect {v} fewer goals' },
  // The slot adds v × its score to the team's attack.
  overlap: { name: 'Overlap', positions: ['DEF'], values: [0.1, 0.2, 0.3], text: 'Adds {v} of his score to attack' },
  // v chemistry pips for the team, past the usual cap.
  playmaker: { name: 'Playmaker', positions: ['MID'], values: [1, 1, 2], text: '+{v} chemistry for the team' },
  // The slot's score × (1 + v).
  engine: { name: 'Engine', positions: ['MID'], values: [0.02, 0.04, 0.06], text: 'His own score +{v}' },
  // Our expected goals × (1 + v).
  poacher: { name: 'Poacher', positions: ['FWD'], values: [0.03, 0.05, 0.08], text: 'We expect {v} more goals' },
  // Big Chances and live moments: the target is v bigger (and the keeper reaches v less).
  clinical: { name: 'Clinical', positions: ['FWD'], values: [0.1, 0.2, 0.3], text: 'Big Chances {v} easier' },
  // The whole line-up × (1 + v).
  captain: { name: 'Captain', positions: ['any'], values: [0.01, 0.02, 0.03], text: 'The whole team +{v}' },
  // The whole line-up × (1 + v) in cups and crew games.
  bigGame: { name: 'Big game', positions: ['any'], values: [0.03, 0.05, 0.08], text: 'The team +{v} in cups and crew games' },
  // Tokens from arcade plays × (1 + v), while he played the last league match.
  arcadeAce: { name: 'Arcade ace', positions: ['any'], values: [0.1, 0.2, 0.3], text: 'Arcade tokens +{v}' },
  // Stadium coins × (1 + v), while he played the last league match.
  crowdFavourite: { name: 'Crowd favourite', positions: ['any'], values: [0.05, 0.1, 0.15], text: 'Stadium coins +{v}' },
}

export const DEFAULT_SKILLS = {
  unlockStars: 3,
  defs: DEFAULT_SKILL_DEFS,
  /**
   * Hand-picked skills for the Stars and Legends, so the best players have character. Anyone not listed draws one
   * from their position's skills and the 'any' ones, from their id: always the same.
   */
  byPlayer: {
    p200: 'shotStopper', // Frode Fjeldan, GK legend 89
    p170: 'sweeper', // Nico Torrente, GK star 84
    p175: 'captain', // Eskil Dovrek, GK star 83
    p176: 'bigGame', // Hollis Fernwick, GK star 81
    p167: 'crowdFavourite', // Livio Castellan, GK star 78
    p199: 'wall', // Dunstan Dunmere, DEF legend 90
    p193: 'overlap', // Bram Grimholt, DEF legend 88
    p178: 'captain', // Leif Skarn, DEF star 84
    p179: 'bigGame', // Dante Giralda, DEF star 82
    p177: 'arcadeAce', // Morgan Ashgrove, DEF star 79
    p183: 'wall', // Benito Quintara, DEF star 79
    p189: 'overlap', // Bram Fjeldan, DEF star 79
    p188: 'captain', // Lorcan Ashgrove, DEF star 77
    p197: 'playmaker', // Corvin Jarlsen, MID legend 94
    p195: 'engine', // Nico Marisol, MID legend 91
    p166: 'captain', // Idris Emberly, MID star 84
    p174: 'bigGame', // Garrick Harrowick, MID star 84
    p169: 'crowdFavourite', // Leif Dovrek, MID star 82
    p182: 'arcadeAce', // Halden Hesvik, MID star 82
    p184: 'playmaker', // Orrin Heathcote, MID star 81
    p180: 'engine', // Livio Quintara, MID star 79
    p187: 'captain', // Dante Marisol, MID star 78
    p196: 'poacher', // Jasper Thistledown, FWD legend 93
    p191: 'clinical', // Orrin Oakhurst, FWD legend 90
    p194: 'bigGame', // Idris Harrowick, FWD legend 90
    p171: 'captain', // Halden Dovrek, FWD star 84
    p172: 'arcadeAce', // Dunstan Cinderfield, FWD star 80
    p186: 'poacher', // Bram Dovrek, FWD star 79
    p173: 'clinical', // Cedric Heathcote, FWD star 78
    p181: 'bigGame', // Finlay Rushworth, FWD star 78
  } as Record<string, SkillId>,
  /** How much auto pick weighs a skill against rating: 1 counts each at about what it is worth in a match. */
  pickWeight: 1,
}

export const skillsSchema = z.object({
  unlockStars: z.number().int().min(1).default(3),
  defs: z.record(z.enum(SKILL_IDS), skillDefSchema).default(DEFAULT_SKILL_DEFS),
  byPlayer: z.record(z.string(), z.enum(SKILL_IDS)).default(DEFAULT_SKILLS.byPlayer),
  pickWeight: z.number().nonnegative().default(1),
}).default(DEFAULT_SKILLS)
export type SkillsConfig = z.infer<typeof skillsSchema>
