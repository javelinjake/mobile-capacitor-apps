import { GameRuleError } from './errors'

// A costly action can name what the player saw when they tapped: the card's training, its stars, the level a build
// would reach, the cup round. A request sent again after its answer was lost then meets the state it made, sees the
// number has moved on and is refused, instead of training, merging or building a second time. A request that names
// nothing (an app from before) is checked as it always was.

/** What the player saw is no longer so: the action was done already, perhaps by a request whose answer was lost. */
export const SEEN_CHANGED = 'seen-changed'

/** Refuses when the player named what they saw (`seen`) and it is not what is there now (`now`). */
export function checkSeen(now: number, seen: number | undefined, message: string): void {
  if (seen !== undefined && seen !== now)
    throw new GameRuleError(SEEN_CHANGED, message)
}

/** A seen number from a request's body: a whole number, or undefined when it was not sent. Anything else is refused. */
export function seenFrom(value: unknown, name: string): number | undefined {
  if (value === undefined || value === null)
    return undefined
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0)
    throw new GameRuleError('bad-seen', `${name} must be a whole number.`)
  return value
}
