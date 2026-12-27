import type { Hand } from './hand'

/**
 * Plays the whole game through the same few things a person has: tapping, A, and what is on a page. It knows no more
 * than `guide` would tell it, and buys what the pages say is missing. One that `looksIntoThings` goes up to anything broken
 * it can get to first, without waiting for anybody to ask. One that `goesDownTheLine` gets on the railcar when there is
 * something to do at the other end, and gets back on it when there is not. Its `hand` is how good it is at the bench.
 * One that `ordersByVan` sends for its filament and waits for the morning, and only goes to a counter for what it cannot
 * pay the van for. One that `goesToTheBeach` does, some mornings, before anything else. One that `takesThingsApart` never
 * misses a kerb day, or anything in the skip. One that `givesThings` sees to the notice board, and makes everybody what they
 * would love. It says "Not now" to every side quest, unless it is given an `answer`: then it does all of them, and always
 * gives the first of the two answers, or the second. It goes to every big day it can get to, and plays it as well as its hand
 * is good. One that `buildsPlans` stays on after the light and sees to the board in the post office. One that is
 * `tooBusyForStrangers` puts a letter from away in a drawer, and mends nothing for whoever wrote it.
 */
export interface RobotOptions {
  looksIntoThings?: boolean
  goesDownTheLine?: boolean
  hand?: Hand
  ordersByVan?: boolean
  takesThingsApart?: boolean
  answer?: 0 | 1
  goesToTheBeach?: boolean
  buildsPlans?: boolean
  givesThings?: boolean
  tooBusyForStrangers?: boolean
}
