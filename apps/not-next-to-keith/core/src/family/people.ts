import type { Feature, Person } from '../types'
import { PEOPLE_IDS } from '../types'

export interface Relative {
  id: Person
  /** What it says on their name badge. */
  name: string
  /** What the family calls them when they are being formal about it. */
  fullName: string
  /** Who they are, for the family album. */
  bio: string
  /** What they usually want, for the family album. */
  wants: string
  /** Something in the room they like to sit near, which the maker leans towards. */
  likes?: Feature
}

const RELATIVES: Record<Person, Omit<Relative, 'id'>> = {
  keith: { name: 'Keith', fullName: 'Uncle Keith', bio: 'Everybody’s uncle. Means well, loudly.', wants: 'To be by the kitchen', likes: 'kitchen' },
  jean: { name: 'Jean', fullName: 'Auntie Jean', bio: 'Hasn’t spoken to Keith since 2009.', wants: 'To be nowhere near Keith' },
  nan: { name: 'Nan', fullName: 'Nan', bio: 'Runs the family from a chair.', wants: 'To see the cake', likes: 'cake' },
  mo: { name: 'Mo', fullName: 'Mo', bio: 'Best man at every wedding, somehow.', wants: 'To face his brother' },
  dev: { name: 'Dev', fullName: 'Dev', bio: 'Mo’s brother. Same argument since 1998.', wants: 'To face Mo' },
  sofia: { name: 'Sofia', fullName: 'Sofia', bio: 'Dev’s girlfriend. The hat’s non-negotiable.', wants: 'Room for the hat' },
  ray: { name: 'Ray', fullName: 'Ray', bio: 'Bev’s ex. Still gets the invitations.', wants: 'Someone in between' },
  bev: { name: 'Bev', fullName: 'Bev', bio: 'Brings her own wine.', wants: 'Someone in between', likes: 'speaker' },
  tony: { name: 'Tony', fullName: 'Tony', bio: 'Has a taxi at ten.', wants: 'The chair by the door', likes: 'door' },
  pat: { name: 'Pat', fullName: 'Pat', bio: 'Nobody’s sure whose side they’re on.', wants: 'Not to be asked' },
  chloe: { name: 'Chloe', fullName: 'Chloe', bio: 'Married Marcus in your very first puzzle.', wants: 'Marcus' },
  marcus: { name: 'Marcus', fullName: 'Marcus', bio: 'Married Chloe in your very first puzzle.', wants: 'Chloe' },
  priya: { name: 'Priya', fullName: 'Priya', bio: 'Planned the seating. Nobody stuck to it.', wants: 'A quiet life' },
  tom: { name: 'Tom', fullName: 'Tom', bio: 'Agrees with whoever spoke last.', wants: 'A quiet life' },
}

/** The fourteen relatives, in album order. */
export const PEOPLE: readonly Relative[] = PEOPLE_IDS.map(id => ({ id, ...RELATIVES[id] }))

export function nameOf(person: Person): string {
  return RELATIVES[person].name
}

export function relative(person: Person): Relative {
  return { id: person, ...RELATIVES[person] }
}

/** "Priya and Tom", for the top of the table and the share picture. */
export function coupleNames([one, other]: readonly [Person, Person]): string {
  return `${nameOf(one)} and ${nameOf(other)}`
}

export const FEATURE_NAMES: Record<Feature, string> = {
  cake: 'the cake',
  kitchen: 'the kitchen',
  speaker: 'the speaker',
  door: 'the door',
}
