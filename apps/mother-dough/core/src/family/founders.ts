import type { LookId } from '../jars/jars'

/**
 * The twelve every family goes back to. The game made them up, and says so wherever they turn up. `owner` is who is said
 * to have started him, and `name` is what they called him.
 *
 * These are a first draft, apart from Moira in Leeds: the spec leaves the other eleven for the game's owner to write. A
 * founder's `id` can't change once anybody has a piece of him. The words can.
 */
export interface Founder { id: string, owner: string, name: string, town: string, look: LookId, since: number }

export const FOUNDERS = [
  { id: 'moira', owner: 'Moira', name: 'Old Faithful', town: 'leeds', look: 'green', since: 2026 },
  { id: 'desmond', owner: 'Desmond', name: 'The Lodger', town: 'cardiff', look: 'red', since: 2026 },
  { id: 'agnes', owner: 'Agnes', name: 'Wee Betty', town: 'glasgow', look: 'blue', since: 2026 },
  { id: 'yusuf', owner: 'Yusuf', name: 'Sir Rise-a-Lot', town: 'bradford', look: 'mustard', since: 2026 },
  { id: 'pearl', owner: 'Pearl', name: 'Pudding', town: 'norwich', look: 'sky', since: 2026 },
  { id: 'colm', owner: 'Colm', name: 'Himself', town: 'derry', look: 'green', since: 2026 },
  { id: 'ines', owner: 'Ines', name: 'Vesuvius', town: 'bristol', look: 'red', since: 2026 },
  { id: 'ted', owner: 'Ted', name: 'Grumbles', town: 'hull', look: 'paper', since: 2026 },
  { id: 'mei', owner: 'Mei', name: 'Cloud', town: 'manchester', look: 'blue', since: 2026 },
  { id: 'rhona', owner: 'Rhona', name: 'The Beast', town: 'inverness', look: 'mustard', since: 2026 },
  { id: 'winston', owner: 'Winston', name: 'Flour Power', town: 'birmingham', look: 'red', since: 2026 },
  { id: 'kath', owner: 'Kath', name: 'Stinky', town: 'newcastle', look: 'sky', since: 2026 },
] as const satisfies readonly Founder[]

export type FounderId = typeof FOUNDERS[number]['id']
export const isFounderId = (value: unknown): value is FounderId => FOUNDERS.some(({ id }) => id === value)
export const founderById = (id: FounderId): Founder => FOUNDERS.find(founder => founder.id === id)!

/** "Moira’s", and "James’s". */
export const belongingTo = (owner: string) => `${owner}’s`
