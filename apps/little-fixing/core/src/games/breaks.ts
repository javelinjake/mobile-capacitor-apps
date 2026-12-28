/**
 * The ways a thing can break, and how to tell which it was by looking. There are four and no others: Mending Morning asks
 * the same question, and what you learn from one is true at the other.
 */

export type BreakId = 'worn' | 'snapped' | 'melted' | 'missing'

export interface Break {
  id: BreakId
  /** On a button, under its picture. */
  name: string
  /** How you can tell, from looking at it. */
  tell: string
  /** What it says about the plastic to use next time. */
  next: string
}

/** In the order they are always shown in, so each is in the same place every time. */
export const BREAKS: readonly Break[] = [
  {
    id: 'worn',
    name: 'Worn',
    tell: 'The edges have gone round and shiny.',
    next: 'Something rubbed it, a little every day. Next time, one that doesn’t mind being rubbed: Nylon.',
  },
  {
    id: 'snapped',
    name: 'Snapped',
    tell: 'It’s in two, with rough edges, and the two would still fit together.',
    next: 'It was pulled too hard, all at once. Next time, PETG for pulling, or TPU if it has to bend.',
  },
  {
    id: 'melted',
    name: 'Melted',
    tell: 'It’s sagged, and gone hard again with a drip on it.',
    next: 'It got too hot, and PLA minds that most. Next time, Nylon near a heater, or ASA in the sun.',
  },
  {
    id: 'missing',
    name: 'A bit missing',
    tell: 'It’s as good as new, right up to the gap.',
    next: 'There was nothing wrong with the plastic. Make the bit that’s gone, in the same again.',
  },
]

export function breakCalled(id: BreakId): Break {
  return BREAKS.find(kind => kind.id === id)!
}
