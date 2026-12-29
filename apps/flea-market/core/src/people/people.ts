import type { Person, PersonId } from './types'

/** The twelve regulars, in the order they start coming. The numbers are never shown to anybody. */
export const PEOPLE: readonly Person[] = [
  { id: 'osei', name: 'Mr Osei', pronoun: 'he', fromDay: 1, isFree: true, top: 1.15, startsAt: 0.75, patience: 3, learned: 'Fair man. Starts close to what he’ll pay.', paidMost: 'He shook your hand twice.' },
  { id: 'pat', name: 'Pat', pronoun: 'she', fromDay: 1, isFree: true, top: 1.5, startsAt: 0.42, patience: 4, learned: 'Rude about everything. Pays well in the end.', paidMost: 'She still called it tat.' },
  { id: 'jas', name: 'Jas', pronoun: 'they', fromDay: 1, isFree: true, top: 0.85, startsAt: 0.8, patience: 2, learned: 'Loves it all. Hasn’t got any money.', paidMost: 'That was the bus fare as well.' },
  { id: 'keith', name: 'Keith', pronoun: 'he', fromDay: 1, isFree: true, top: 1, startsAt: 0.5, patience: 5, learned: 'Will go on all day. Never pays over the odds.', paidMost: 'He asked for a bag. There isn’t a bag.' },
  { id: 'vera', name: 'Vera', pronoun: 'she', fromDay: 2, isFree: true, top: 1.7, startsAt: 0.55, patience: 1, learned: 'Pays a lot for a memory. Don’t push her.', paidMost: 'She kissed it on the way out.' },
  { id: 'lol', name: 'Lol the dealer', pronoun: 'he', fromDay: 3, isFree: true, top: 1.1, startsAt: 0.6, patience: 4, learned: 'He hasn’t. He’ll sell yours for double.', paidMost: 'He’ll still make money on it.' },
  { id: 'gus', name: 'Gus', pronoun: 'he', fromDay: 4, isFree: true, top: 1.35, startsAt: 0.7, patience: 2, learned: 'Too shy to say he wants it.', paidMost: 'He thanked you four times.' },
  { id: 'dee', name: 'Dee', pronoun: 'she', fromDay: 5, isFree: true, top: 1.25, startsAt: 0.45, patience: 2, learned: 'Fast. One silly price and she’s gone.', paidMost: 'She was back on the phone before you’d counted it.' },
  { id: 'lund', name: 'Professor Lund', pronoun: 'he', fromDay: 7, isFree: false, top: 1.9, startsAt: 0.5, patience: 3, learned: 'If he hums twice, it’s worth a lot to him.', paidMost: 'He wouldn’t say why. He ran.' },
  { id: 'twins', name: 'The twins', pronoun: 'they', fromDay: 8, isFree: false, top: 1.05, startsAt: 0.65, patience: 3, learned: 'Count it with them.', paidMost: 'You counted it together. It took a while.' },
  { id: 'mo', name: 'Mo', pronoun: 'they', fromDay: 10, isFree: false, top: 1.3, startsAt: 0.85, patience: 3, learned: 'Honest. Too honest.', paidMost: 'They told you exactly where the money came from.' },
  { id: 'blythe', name: 'Lady Blythe', pronoun: 'she', fromDay: 12, isFree: false, top: 2.2, startsAt: 0.6, patience: 1, learned: 'She’s never asked what anything costs. Don’t make her start.', paidMost: 'She didn’t wait for change. She’s never heard of it.' },
]

const BY_ID = Object.fromEntries(PEOPLE.map(person => [person.id, person])) as Record<PersonId, Person>

export const personById = (id: PersonId): Person => BY_ID[id]

export const isPersonId = (value: string): value is PersonId => value in BY_ID
