import type { Person, PersonId } from './types'
import { PEOPLE as EVERYBODY, personById as everythingAbout } from './people'

/** What a screen can know about one of the regulars. What they would pay, and how patient they are, is left behind. */
export type PersonFacts = Pick<Person, 'id' | 'name' | 'pronoun' | 'fromDay' | 'isFree' | 'learned' | 'paidMost'>

const factsOf = ({ id, name, pronoun, fromDay, isFree, learned, paidMost }: Person): PersonFacts => ({ id, name, pronoun, fromDay, isFree, learned, paidMost })

export const PEOPLE: readonly PersonFacts[] = EVERYBODY.map(factsOf)

export const personById = (id: PersonId): PersonFacts => factsOf(everythingAbout(id))
