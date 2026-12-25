export const LOOK_IDS = ['red', 'blue', 'green', 'mustard', 'blackout', 'paper', 'sky', 'picnic', 'sock', 'bobble', 'shower', 'clip', 'tin', 'teapot'] as const
export type LookId = typeof LOOK_IDS[number]

/** A jar, and what goes over the top of it. None of them does anything: he doesn't rise any faster in a teapot. */
export interface Look { id: LookId, name: string, note: string, free: boolean }

export const LOOKS: readonly Look[] = [
  { id: 'red', name: 'Red cloth', note: 'The one that came with the jar', free: true },
  { id: 'blue', name: 'Blue cloth', note: 'What every new piece wears', free: true },
  { id: 'green', name: 'Green cloth', note: 'Was a napkin', free: true },
  { id: 'mustard', name: 'Mustard cloth', note: 'It was yellow once', free: false },
  { id: 'blackout', name: 'Blackout cloth', note: 'For light sleepers', free: false },
  { id: 'paper', name: 'Brown paper', note: 'And string, tied twice', free: false },
  { id: 'sky', name: 'Sky cloth', note: 'Partly cloudy', free: false },
  { id: 'picnic', name: 'Picnic cloth', note: 'Matches the table', free: false },
  { id: 'sock', name: 'Football sock', note: 'Washed, mostly', free: false },
  { id: 'bobble', name: 'Bobble hat', note: 'Knitted by somebody’s nan', free: false },
  { id: 'shower', name: 'Shower cap', note: 'From a hotel in Rhyl', free: false },
  { id: 'clip', name: 'Clip-top lid', note: 'He can still breathe', free: false },
  { id: 'tin', name: 'Biscuit tin', note: 'For once, no sewing kit', free: false },
  { id: 'teapot', name: 'Glass teapot', note: 'Don’t pour', free: false },
]

/** What a new piece arrives in. */
export const FIRST_LOOK: LookId = 'blue'
export const isLookId = (value: unknown): value is LookId => LOOK_IDS.includes(value as LookId)
export const lookById = (id: LookId) => LOOKS.find(look => look.id === id)!
export const SOLD_LOOKS = LOOKS.filter(look => !look.free)
export const looksOwned = (ownsTheSet: boolean) => LOOKS.filter(look => look.free || ownsTheSet)
