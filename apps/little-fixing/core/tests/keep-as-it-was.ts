import * as everything from '../src'
import * as players from '../src/simulate'

/**
 * Test files share what they have read, so one that changed a line or a number in the game would change it for every file
 * after it, and which those are depends on the order. Nothing in the game changes itself, so here nothing can: a test that
 * tries is told so there and then, and goes on the list in `vitest.config.ts` of files with a copy of their own.
 */
function keep(thing: unknown): void {
  if (typeof thing !== 'object' || thing === null || Object.isFrozen(thing) || thing instanceof Map || thing instanceof Set || thing instanceof WeakMap)
    return
  Object.freeze(thing)
  Object.values(thing).forEach(keep)
}

Object.values({ ...everything, ...players }).forEach(keep)
