export interface CarColour {
  id: ColourId
  name: string
  body: string
  /** The wings. */
  trim: string
  needsSeason: boolean
}

export type ColourId = 'marigold' | 'gulf-coast' | 'racing-green' | 'pit-lane' | 'grape' | 'pavement' | 'watermelon' | 'midnight'

/** Looks only. Nothing here, or anywhere else, makes a car quicker. */
export const COLOURS: readonly CarColour[] = [
  { id: 'marigold', name: 'Marigold', body: '#FFD84A', trim: '#FFFFFF', needsSeason: false },
  { id: 'gulf-coast', name: 'Gulf coast', body: '#8FD0E8', trim: '#FF6A13', needsSeason: false },
  { id: 'racing-green', name: 'Racing green', body: '#0B7A4B', trim: '#FFD84A', needsSeason: false },
  { id: 'pit-lane', name: 'Pit lane', body: '#FFFFFF', trim: '#D4261A', needsSeason: false },
  { id: 'grape', name: 'Grape', body: '#7A3FD1', trim: '#C9A7FF', needsSeason: true },
  { id: 'pavement', name: 'Pavement', body: '#8C979B', trim: '#14323C', needsSeason: true },
  { id: 'watermelon', name: 'Watermelon', body: '#FF5C7A', trim: '#0B7A4B', needsSeason: true },
  { id: 'midnight', name: 'Midnight', body: '#24408E', trim: '#8FD0E8', needsSeason: true },
]

/** Last week's winner. */
export const GOLD_WING = '#F2B705'

export const colourOf = (id: unknown): CarColour => COLOURS.find(colour => colour.id === id) ?? COLOURS[0]!

/** A free one for somebody new, by turns, so a group does not start out all yellow. */
export function firstColour(number: number): ColourId {
  const free = COLOURS.filter(colour => !colour.needsSeason)
  return free[Math.abs(Math.trunc(number)) % free.length]!.id
}
