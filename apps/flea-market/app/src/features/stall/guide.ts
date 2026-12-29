import type { StallView } from '@ld/flea-market-core'
import { canPair, isSame } from '@ld/flea-market-core'

/** Where the hand on the first day points. */
export type Pointing = { kind: 'van' } | { kind: 'pair', from: number, to: number } | { kind: 'customer', place: number }

/** Two the same, and if there is a choice, two that make something somebody here is waiting for. */
export function findPair({ board, here }: StallView): { from: number, to: number } | null {
  const pairs = board.flatMap((held, from) => {
    const to = held ? board.findIndex((other, at) => at > from && other !== null && canPair(held, other)) : -1
    const isWanted = held !== null && here.some(customer => customer !== null && isSame(customer.wants, { line: held.line, step: held.step + 1 }))
    return to >= 0 ? [{ from, to, isWanted }] : []
  })
  const best = pairs.find(({ isWanted }) => isWanted) ?? pairs[0]
  return best ? { from: best.from, to: best.to } : null
}

/**
 * What to show somebody who has never played: get things out, put two together, and serve whoever wants it. Null once
 * they have done all three, or when there is nothing useful to point at.
 */
export function pointAt(view: StallView, { hasMade, hasSold }: { hasMade: boolean, hasSold: boolean }): Pointing | null {
  if (hasMade && hasSold)
    return null
  const pair = hasMade ? null : findPair(view)
  if (pair)
    return { kind: 'pair', ...pair }
  const place = view.here.findIndex(customer => customer !== null && customer.readyAt !== null)
  if (place >= 0)
    return { kind: 'customer', place }
  // Twice is enough to know what the button does.
  return !hasMade && view.van > 0 && view.board.filter(held => held !== null).length < 2 ? { kind: 'van' } : null
}
