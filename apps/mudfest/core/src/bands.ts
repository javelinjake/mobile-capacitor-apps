/** What comes with a band. Each is a real rule, not a joke: see `day.ts`, `people.ts` and `trouble.ts`. */
export type Twist = 'food' | 'dry' | 'rain' | 'late' | 'jump' | 'power' | 'tow'

export interface Band {
  id: string
  name: string
  pull: 1 | 2 | 3 | 4 | 5
  cost: number
  twist: Twist | null
}

export const BANDS: readonly Band[] = [
  { id: 'shed', name: 'Dad’s Shed', pull: 1, cost: 100, twist: 'food' },
  { id: 'shandy', name: 'Half a Shandy', pull: 1, cost: 100, twist: 'dry' },
  { id: 'damp', name: 'Slightly Damp', pull: 2, cost: 250, twist: 'rain' },
  { id: 'contraflow', name: 'The Contraflow', pull: 2, cost: 200, twist: 'late' },
  { id: 'carpet', name: 'Nan’s Carpet', pull: 2, cost: 300, twist: null },
  { id: 'roundabout', name: 'DJ Roundabout', pull: 2, cost: 250, twist: 'jump' },
  { id: 'kevin', name: 'Kevin and the Extensions', pull: 2, cost: 250, twist: 'power' },
  { id: 'tractor', name: 'Tractor Factor', pull: 3, cost: 500, twist: 'tow' },
  { id: 'property', name: 'The Lost Property', pull: 3, cost: 550, twist: null },
  { id: 'coat', name: 'Big Coat', pull: 3, cost: 500, twist: 'rain' },
  { id: 'disco', name: 'Uncle Disco', pull: 3, cost: 400, twist: 'jump' },
  { id: 'passive', name: 'The Passive Aggressives', pull: 3, cost: 400, twist: 'late' },
  { id: 'cheese', name: 'Cheese Board', pull: 3, cost: 500, twist: 'food' },
  { id: 'carpark', name: 'The Car Park Attendants', pull: 3, cost: 500, twist: 'power' },
  { id: 'brass', name: 'Brass Neck', pull: 4, cost: 900, twist: 'dry' },
  { id: 'layby', name: 'Layby', pull: 4, cost: 750, twist: 'jump' },
  { id: 'moist', name: 'Moist', pull: 4, cost: 850, twist: 'rain' },
  { id: 'sheila', name: 'Sheila', pull: 5, cost: 1600, twist: null },
  { id: 'shop', name: 'The Big Shop', pull: 5, cost: 1300, twist: 'late' },
  { id: 'weather', name: 'Weather Permitting', pull: 5, cost: 1450, twist: 'dry' },
]

/** The two sizes of band each slot offers, by day: a cheaper one and a bigger one. */
export const SLOTS = [
  [[1, 2], [2, 3], [3, 4]],
  [[1, 2], [2, 3], [4, 5]],
  [[2, 3], [3, 4], [4, 5]],
] as const
