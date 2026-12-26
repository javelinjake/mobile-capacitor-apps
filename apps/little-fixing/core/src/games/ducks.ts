import type { Save } from '../rules/types'

/** The nine ducks you can win. They live along the edge of your bath, in this order. */

export const DUCKS = [
  { id: 'duck-margaret', name: 'Margaret', looksLike: 'a plain yellow duck' },
  { id: 'duck-admiral', name: 'The Admiral', looksLike: 'a duck in a big blue hat' },
  { id: 'duck-snorkel', name: 'Philip', looksLike: 'a duck with a snorkel' },
  { id: 'duck-scarf', name: 'Winnie', looksLike: 'a duck in a long woolly scarf' },
  { id: 'duck-swan', name: 'Beryl', looksLike: 'a white duck with a very long neck' },
  { id: 'duck-glasses', name: 'Steve', looksLike: 'a duck in dark glasses' },
  { id: 'duck-pigeon', name: 'Keith', looksLike: 'a pigeon' },
  { id: 'duck-crown', name: 'Your Majesty', looksLike: 'a duck in a paper crown' },
  { id: 'duck-little', name: 'Also Margaret', looksLike: 'a very small yellow duck' },
] as const

export type DuckId = typeof DUCKS[number]['id']
export type Duck = typeof DUCKS[number]

export const duckCalled = (id: DuckId): Duck => DUCKS.find(duck => duck.id === id)!

/** The ones on your bath, in the order they sit there. */
export const yourDucks = (save: Pick<Save, 'finds'>): Duck[] => DUCKS.filter(({ id }) => (save.finds[id] ?? 0) > 0)

/** The ones still to be won. Nobody ever wins the same one twice: there is only one of each. */
export const ducksToWin = (save: Pick<Save, 'finds'>): Duck[] => DUCKS.filter(({ id }) => !save.finds[id])
