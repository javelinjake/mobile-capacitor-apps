import type { BreakId } from './breaks'
import type { Box, Piece, Thing } from './things/types'
import { createDice } from '../rules/dice'
import numbers from './apart.json'
import { BREAKS } from './breaks'
import { alarmClock, deskLamp, readingLight } from './things/bedside'
import { breadBin, toaster, whisk } from './things/kitchen'
import { beeRadio, cassettePlayer, jokeBox } from './things/playing'
import { bathToy, mouse, train } from './things/toys'

/**
 * Taking a broken thing to bits. What has come away so far is a list of pulls, oldest first, and everything else is worked
 * out from it. A thing comes away when nothing is on top of it. Nothing ever breaks, and there is no way to get stuck.
 */

export type { Box, Failed, Kind, Piece, Thing } from './things/types'

/** Where they are left, the skip, and the bench in your room. In tiles: across, down, and how many wide and high. */
export const { doors: DOORS, skip: SKIP, bench: BENCH } = numbers
/** How many screws and springs you keep from each of them. */
export const FOR_THE_JAR = numbers.forTheJar

/** What has been pulled, in order. One that takes two goes is in it twice. */
export type Pulls = readonly string[]

/** The bit that failed, which is last out and is not one of the pieces. */
export const FAILED = 'failed'

const ALL = [toaster, deskLamp, cassettePlayer, mouse, alarmClock, whisk, train, breadBin, bathToy, readingLight, jokeBox, beeRadio]

/** All twelve, in the order they turn up. */
export const THINGS: readonly Thing[] = numbers.order.map(id => ALL.find(thing => thing.id === id)!)

export const thingCalled = (id: string): Thing | undefined => THINGS.find(thing => thing.id === id)

const pieceOf = (thing: Thing, id: string): Piece => thing.pieces.find(piece => piece.id === id)!
const timesPulled = (pulls: Pulls, id: string) => pulls.filter(one => one === id).length

export const isOff = (thing: Thing, pulls: Pulls, id: string): boolean => timesPulled(pulls, id) >= pieceOf(thing, id).says.length

/** What is still where it was, from the top down. */
export const stillOn = (thing: Thing, pulls: Pulls): Piece[] => thing.pieces.filter(({ id }) => !isOff(thing, pulls, id))

/** Where a piece is now. One that has had the first of its two goes has moved along. */
export function whereItIs({ id, at, slides }: Piece, pulls: Pulls): Box {
  if (!slides || timesPulled(pulls, id) === 0)
    return at
  const [x, y, width, height] = at
  return [x + slides[0], y + slides[1], width, height]
}

/** Edges that only just meet are beside each other, and not on top. */
const HARDLY = 2

/** One of them lies on the other. */
export function isOver([x, y, width, height]: Box, [left, top, wide, high]: Box): boolean {
  return Math.min(x + width, left + wide) - Math.max(x, left) > HARDLY && Math.min(y + height, top + high) - Math.max(y, top) > HARDLY
}

/** What is lying on it, nearest the top first. */
export function onTopOf(thing: Thing, pulls: Pulls, id: string): Piece[] {
  const on = stillOn(thing, pulls)
  if (id === FAILED)
    return on
  const index = on.findIndex(piece => piece.id === id)
  const box = whereItIs(on[index]!, pulls)
  return on.slice(0, index).filter(other => isOver(whereItIs(other, pulls), box))
}

/** Everything that keeps it where it is: what lies on it, and then anything else that has to go first. */
export function heldBy(thing: Thing, pulls: Pulls, id: string): Piece[] {
  const above = onTopOf(thing, pulls, id)
  if (id === FAILED)
    return above
  const { needs = [] } = pieceOf(thing, id)
  const others = needs[timesPulled(pulls, id)] ?? []
  return [...above, ...others.filter(other => !isOff(thing, pulls, other) && above.every(piece => piece.id !== other)).map(other => pieceOf(thing, other))]
}

export const isFree = (thing: Thing, pulls: Pulls, id: string): boolean => heldBy(thing, pulls, id).length === 0

/** What to take off first, for the one you are pulling at: only ever things that would come away now. They are what winks. */
export function takeFirst(thing: Thing, pulls: Pulls, id: string): Piece[] {
  const found = heldBy(thing, pulls, id).flatMap(piece => isFree(thing, pulls, piece.id) ? [piece] : takeFirst(thing, pulls, piece.id))
  return thing.pieces.filter(piece => found.includes(piece))
}

/** One pull. The very same list when it is held, or off already. */
export function pull(thing: Thing, pulls: Pulls, id: string): Pulls {
  const piece = thing.pieces.find(one => one.id === id)
  if (!piece || isOff(thing, pulls, id) || !isFree(thing, pulls, id))
    return pulls
  return [...pulls, id, ...(piece.with ? [piece.with] : [])]
}

/** Nothing left but the bit in the middle. */
export const isInBits = (thing: Thing, pulls: Pulls): boolean => stillOn(thing, pulls).length === 0

/** This much of a piece has to show before you can see it is there. */
const ENOUGH = 0.2

/** Whatever you can see, and so could touch, from the top down. The bit in the middle only once it is all that is left. */
export function inSight(thing: Thing, pulls: Pulls): Piece[] {
  const on = stillOn(thing, pulls)
  return on.filter((piece, index) => {
    const above = on.slice(0, index).map(other => whereItIs(other, pulls))
    const [left, top, width, height] = whereItIs(piece, pulls)
    let showing = 0
    for (let y = top; y < top + height; y++) {
      for (let x = left; x < left + width; x++) {
        if (!above.some(([atX, atY, wide, high]) => x >= atX && x < atX + wide && y >= atY && y < atY + high))
          showing++
      }
    }
    return showing >= width * height * ENOUGH
  })
}

/** What is said as this pull of it happens. Asked with the pulls from before it. */
export const saidOfPull = (thing: Thing, pulls: Pulls, id: string): string => pieceOf(thing, id).says[timesPulled(pulls, id)]!

/**
 * The pictures to choose between, for why it failed: the right one, and the others by the dice, always in the order they are
 * kept in. The same ones however many times you look.
 */
export function pickFrom({ seed }: { seed: number }, thing: Thing): BreakId[] {
  const { how } = thing.failed
  const dice = createDice({ seed, day: THINGS.indexOf(thing) }, `breaks-${thing.id}`)
  const others = BREAKS.map(({ id }) => id).filter(id => id !== how)
  while (others.length > numbers.picturesToPickFrom - 1)
    others.splice(dice.int(0, others.length - 1), 1)
  return BREAKS.map(({ id }) => id).filter(id => id === how || others.includes(id))
}
