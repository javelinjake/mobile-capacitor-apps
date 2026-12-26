import type { Village } from '@ld/little-fixing-core'
import { findItem } from '@ld/little-fixing-core'

/** What is in a box or on a plate, in words. */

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

/** "Gate handle ×2, Radio knob, Stall pegs". */
export const listOf = (village: Village, items: readonly string[]): string => severalOf(village, items).map(timesOf).join(', ')
