/**
 * How a simulated player behaves. These are not part of the game: they describe a person of middling skill, and they
 * were picked so that Cup final gives the same table as the build spec. If the rules change, leave these alone and
 * change the day instead.
 */
export const HABITS = {
  /** They see the dial this many seconds late. */
  seesLate: 0.6,
  /** They move one control about this often, give or take a sixth. */
  movesEvery: 1.6,
  movesUnevenly: 1 / 6,
  /** Closer to 50 than this, they leave the gas alone. */
  noticesWithin: 0.15,
  /** Somebody who only reacts leaves it until the needle is out of the green band. */
  reactsWithin: 0.2,
  /** GW of gas they add for each hertz it is out. */
  gasPerHertz: 1.1,
  /** They hold hydro below the first, and let go above the second. */
  hydroBelow: 49.3,
  hydroUntil: 49.6,
  /** Worth holding only with at least this much of a full reservoir left. */
  hydroLeft: 0.05,
  /** They ask for more imports below the first, and send some back above the second. */
  importsBelow: 48.9,
  importsUntil: 49.9,
  importsAtMost: 2.5,
  /** A surge that takes this long to fade is worth burning gas for. A shorter one is left to hydro. */
  lastingFade: 20,
} as const
