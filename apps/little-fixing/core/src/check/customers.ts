import type { CustomerKind } from '../rules/haggling'
import type { Customer } from '../story/types'

/** Which kind of customer somebody seems to be, going only by what they say and how they stand. There should be one, and it should be the right one. */

const GIVES_IT_AWAY: Record<CustomerKind, string[]> = {
  neighbour: ['who made', 'whose', 'made for', 'turned it over', 'turning it over', 'turned over'],
  bargain: ['ticket', 'price', 'how much', 'pay', 'budget'],
  collector: ['gloves', 'number', 'numbers', 'the only one', 'collection', 'catalogue', 'cabinet'],
  unsure: ['upside down', 'which way up', 'what does it do', 'what it’s for'],
}

function kindsIn(words: string): CustomerKind[] {
  return (Object.entries(GIVES_IT_AWAY) as [CustomerKind, string[]][])
    .filter(([, all]) => new RegExp(`\\b(?:${all.join('|')})\\b`).test(words.toLowerCase()))
    .map(([kind]) => kind)
}

/** What the player has to go on: the words and the stance, together. */
export const seemsLike = ({ says, does }: Pick<Customer, 'says' | 'does'>): CustomerKind[] => kindsIn(`${says} ${does}`)

/** Every one of them points at one kind, and how they stand says it without a word: some people only look at the picture. */
export function checkCustomers(customers: readonly Customer[]): string[] {
  return customers.flatMap(({ id, kind, ...rest }) => {
    const seems = seemsLike(rest)
    const stands = kindsIn(rest.does)
    return [
      ...seems.length === 1 && seems[0] === kind ? [] : [`${id} at the stall seems like ${seems.join(' and ') || 'nobody the check knows'}, and should be ${kind}`],
      ...stands.includes(kind) ? [] : [`${id} at the stall is ${kind}, and you could not tell from how they stand: “${rest.does}”`],
    ]
  })
}
