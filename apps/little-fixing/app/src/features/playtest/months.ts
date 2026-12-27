import type { Month } from '@ld/little-fixing-core'
import type { Stored } from './villages'
import { monthOf, MONTHS } from '@ld/little-fixing-core'
import { STORED } from './villages'

/** The stored villages in the order they come, under the month each is in. A month with none is left out. */
export function byMonth(): { month: Month, stored: Stored[] }[] {
  const inOrder = [...STORED].sort((one, other) => one.save.day - other.save.day || one.save.minute - other.save.minute)
  return MONTHS.map(month => ({ month, stored: inOrder.filter(({ save }) => monthOf(save.day) === month) })).filter(({ stored }) => stored.length > 0)
}
