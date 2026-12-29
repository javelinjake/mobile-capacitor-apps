/**
 * Every number you might want to tune, in one place. Change one, run `pnpm --filter @ld/the-queue-core simulate`, and
 * read the table. Prices and place sizes are with their words, in `content/upgrades.ts` and `content/places.ts`.
 */

/** How a new queue starts. */
export const START = {
  people: 3,
  money: 0,
  /** People a second. */
  arrivals: 0.12,
  takings: 0.05,
}

/** Money a second is people to this power, times takings. Under 1, so each new person is worth a little less. */
export const PEOPLE_POWER = 0.62

/** What an upgrade does: people arrive this many times faster, or everyone spends this many times more. */
export const UPGRADE = { people: 2.05, money: 1.55 }
/** How many upgrades are on sale at once. */
export const ON_SALE = 3

/** "Won't be long now". */
export const TAP = {
  /** A tap adds this many seconds of arrivals... */
  secondsOfArrivals: 1 / 3,
  /** ...or this many people, if that's more. Never under one, so every tap that counts can be seen. */
  atLeast: 1,
  /** One tap counts in this many seconds. */
  everySeconds: 1,
}

/** What a rumour is worth: `least` on arriving at a place, `most` from `fullAt` of the way to the next one. */
export const RUMOUR = { least: 1.2, most: 1.5, fullAt: 0.8 }

/** Growing with the app closed. */
export const AWAY = {
  /** A twentieth of the usual speed. */
  speed: 0.05,
  stepSeconds: 60,
  /** 480 minutes: eight hours. */
  mostSteps: 480,
  /** Away for less than this and nothing is said about it. */
  cardAfterSeconds: 10 * 60,
}

/** The place that has to be paid for: the coast. The queue waits one person short of it. */
export const FREE_UNTIL_PLACE = 4

/** Keeping time while the app is open, in milliseconds. */
export const CLOCK = {
  /** The rules run ten times a second, whatever the screen does. */
  tickMs: 100,
  saveEveryMs: 10_000,
  /** The app was asleep if a tick took longer than this, so the time counts as away. */
  asleepAfterMs: 5_000,
}

/** What people say: one line at a time, this far apart, and how long each stays up. In seconds. */
export const TALK = { soonest: 20, latest: 40, first: 4, shownFor: 7 }

/** What the picture shows happening, in seconds. None of it changes the game. */
export const PICTURE = {
  /** Everybody shuffles up for somebody new, this far apart at the closest. */
  betweenShuffles: 2.5,
  /** The tea sold since last time rises off the table, this far apart. */
  betweenSales: 3,
  /** How long "+1 joined" stays over your head. */
  joinedFor: 1.2,
}

/** Never more people drawn than this. */
export const MOST_DRAWN = 200
/** How much bigger people are with Bigger people switched on. */
export const BIGGER_PEOPLE = 1.5

/** The ending, in seconds. */
export const ENDING = {
  /** Between the five lines said All the way round. */
  betweenLines: 6,
  /** After the counters stop, before the sound does. */
  soundStopsAfter: 1,
  /** Nothing happens. */
  nothing: 3,
  dark: 1.5,
  /** From seeing the ticket to the stamp coming down. */
  stampAfter: 1.4,
  /** How long the walk down the queue takes. */
  credits: 48,
  mostLetters: 40,
  ticketNumber: 70_000_001,
}

/** The reminder. Hours are the phone's own. */
export const REMINDER = { mostADay: 2, quietFrom: 21, quietUntil: 8 }

/** Sound, from 0 to 1. It gets quieter from the first place to the last, and stops at the door. */
export const SOUND = {
  atTheDoor: 1,
  allTheWayRound: 0.15,
  /** Seconds between one and the next: the soonest and the latest. People only shuffle when somebody has joined. */
  shuffle: { soonest: 1.6, latest: 3.2 },
  tut: { soonest: 9, latest: 26 },
  urn: { soonest: 18, latest: 45 },
}
