import type { Box, Village } from '@ld/little-fixing-core'
import { boxPays, findItem, noteFor, planItIsFor, planWords, pounds } from '@ld/little-fixing-core'

/** What is in a box or on a plate, in words. */

/** What a box goes by, however much of it is still to do. One with one thing in it was an order in an older game, and what is for the village goes by the plan. */
export function boxName({ id, pieces }: Box): string {
  const plan = planItIsFor(id)
  if (plan)
    return `For ${planWords[plan.id].short}`
  return pieces.length === 1 ? 'One thing' : `A box of ${pieces.length}`
}

/** Who it is for and what they pay, or that it is for everybody and nobody does. */
export const boxFrom = (box: Box): string => planItIsFor(box.id) ? `${box.pieces.length} to go, for the village` : `${noteFor(box).from}, ${pounds(boxPays(box))}`

export interface Several {
  item: string
  name: string
  count: number
}

/** Two of the same thing are one line that says so, in the order they come up. */
export function severalOf(village: Village, items: readonly string[]): Several[] {
  return [...new Set(items)].map(item => ({ item, name: findItem(village, item).name, count: items.filter(other => other === item).length }))
}

export const timesOf = ({ name, count }: Several): string => count > 1 ? `${name} ×${count}` : name

/** How many kinds are named where there is only room for a line or two. */
const FEW = 4

/** "Gate handle ×2, Radio knob, Stall pegs", and only the first few of a long one. */
export function listOf(village: Village, items: readonly string[]): string {
  const several = severalOf(village, items)
  // One more is quicker to name than to count.
  const named = several.length > FEW + 1 ? several.slice(0, FEW) : several
  const others = items.length - named.reduce((sum, { count }) => sum + count, 0)
  return [...named.map(timesOf), ...others > 0 ? [`and ${others} more`] : []].join(', ')
}
