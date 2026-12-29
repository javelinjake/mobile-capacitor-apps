import type { Thing } from '../goods/things'
import type { PersonFacts } from '../people/facts'
import type { Pronoun } from '../people/types'
import { nameOf } from '../goods/things'

const PENCE = 100

/** £3, £1.20, £1,100, and 50p. */
export function inPounds(price: number): string {
  const pence = Math.round(price * PENCE)
  if (pence > 0 && pence < PENCE)
    return `${pence}p`
  const pounds = Math.floor(pence / PENCE).toString().replace(/\B(?=(?:\d{3})+$)/g, ',')
  const rest = pence % PENCE
  return rest === 0 ? `£${pounds}` : `£${pounds}.${String(rest).padStart(2, '0')}`
}

/** “a milk jug”, “an armchair”. */
export function oneOf(thing: Thing): string {
  const name = nameOf(thing).toLowerCase()
  return `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`
}

export const theThing = (thing: Thing) => nameOf(thing).toLowerCase()

const WORDS: Record<Pronoun, { they: string, theyd: string, theyve: string }> = {
  he: { they: 'he', theyd: 'He’d', theyve: 'He’s' },
  she: { they: 'she', theyd: 'She’d', theyve: 'She’s' },
  they: { they: 'they', theyd: 'They’d', theyve: 'They’ve' },
}

const wordsFor = ({ pronoun }: PersonFacts) => WORDS[pronoun]

const wantsOrWant = (person: PersonFacts) => person.id === 'twins' ? 'want' : 'wants'
const hasOrHave = (person: PersonFacts) => person.id === 'twins' ? 'have' : 'has'

/** “Jas wants a teacup.” */
export const wantsOne = (person: PersonFacts, thing: Thing) => `${person.name} ${wantsOrWant(person)} ${oneOf(thing)}.`

/** “Pat has gone” */
export const hasGone = (person: PersonFacts) => `${person.name} ${hasOrHave(person)} gone`

export const wouldHaveGoneTo = (person: PersonFacts, price: number) => `${wordsFor(person).theyd} have gone to ${inPounds(price)}.`

export const cameUpBy = (person: PersonFacts, by: number) => `${wordsFor(person).theyve} come up ${inPounds(by)} already.`

export const mostEverPaid = (person: PersonFacts) => `That’s the most ${person.pronoun === 'they' ? 'they’ve' : `${person.pronoun}’s`} ever paid you. ${person.paidMost}`

const SMALL = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve']

/** Numbers up to twelve in words, for a sentence. `isStart` gives it a capital. */
export function inWords(count: number, isStart = false): string {
  const word = SMALL[count]
  if (!word)
    return String(count)
  return isStart ? word : word.toLowerCase()
}

/** “8 sales”, “1 sale”. */
export const countOf = (count: number, one: string, many = `${one}s`) => `${count.toLocaleString('en-GB')} ${count === 1 ? one : many}`
