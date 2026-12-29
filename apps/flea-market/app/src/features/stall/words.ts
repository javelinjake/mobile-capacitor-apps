import type { StallView, Thing } from '@ld/flea-market-core'
import { inPounds, isSame, LAST_STEP, nameOf, oneOf, personById, theThing, usualPrice, willHaveIt } from '@ld/flea-market-core'
import { findPair } from './guide'

/** “Teacup. Usually £3. Two make a milk jug.” */
export function aboutThing(thing: Thing): string {
  const usually = `${nameOf(thing)}. Usually ${inPounds(usualPrice(thing))}.`
  return thing.step < LAST_STEP ? `${usually} Two make ${oneOf({ ...thing, step: thing.step + 1 })}.` : usually
}

const plural = (thing: Thing) => `${theThing(thing)}s`

/** “Two teaspoons make a teacup. Jas wants one.” */
function sayPair(view: StallView): string | null {
  const pair = findPair(view)
  const half = pair && view.board[pair.from]
  if (!half)
    return null
  const whole = { ...half, step: half.step + 1 }
  const waiting = view.here.find(customer => customer !== null && isSame(customer.wants, whole))
  return `Two ${plural(half)} make ${oneOf(whole)}. ${waiting ? `${personById(waiting.who).name} wants one.` : 'Drag one onto the other.'}`
}

/** The line under the stall when nothing is picked up and nothing has just happened. It goes with where the hand points. */
export function whatNext(view: StallView, { hasMade, hasSold }: { hasMade: boolean, hasSold: boolean }): string {
  const ready = view.here.find(customer => customer !== null && customer.readyAt !== null)
  if (view.isUntouched && view.board.every(held => held === null))
    return 'Get something out of the van.'
  const pair = hasMade ? null : sayPair(view)
  if (pair)
    return pair
  if (ready && !hasSold)
    return willHaveIt(personById(ready.who), ready.wants)
  if (view.van < 1)
    return ready ? 'The van’s empty, but somebody can still be served.' : 'The van’s empty. Sell what you can, then pack up.'
  if (!view.board.includes(null) && findPair(view) === null)
    return 'No room. Let the scrap man have one.'
  return 'Put two the same together, then tap whoever wants it.'
}

/** How long somebody will stay, for the bottom of their card. */
export function sayGoes(goesLeft: number): string {
  return goesLeft === 1 ? 'Last go' : `${goesLeft} more goes`
}
