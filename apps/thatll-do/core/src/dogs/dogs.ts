import type { Save } from '../save/save'

export type DogId = 'bess' | 'rusty' | 'mist' | 'biscuit' | 'mop' | 'midnight'

/** Something the shop sells, and the name of what it unlocks there. */
export type ProductId = 'no_ads' | 'mist' | 'biscuit' | 'mop'

export const PRODUCTS: readonly ProductId[] = ['no_ads', 'mist', 'biscuit', 'mop']

/** How a dog comes to live with you. */
export type HowYouGetIt
  = | { by: 'start' }
    | { by: 'field', field: number }
    | { by: 'buying', product: ProductId }
    | { by: 'trials', wins: number }

export interface DogCoat {
  id: DogId
  name: string
  coat: string
  how: HowYouGetIt
}

/** Six coats. They all run exactly the same, and the Kennel says so. */
export const DOGS: readonly DogCoat[] = [
  { id: 'bess', name: 'Bess', coat: 'Black and white', how: { by: 'start' } },
  { id: 'rusty', name: 'Rusty', coat: 'Red-brown', how: { by: 'field', field: 5 } },
  { id: 'mist', name: 'Mist', coat: 'Blue merle', how: { by: 'buying', product: 'mist' } },
  { id: 'biscuit', name: 'Biscuit', coat: 'Golden', how: { by: 'buying', product: 'biscuit' } },
  { id: 'mop', name: 'Mop', coat: 'Shaggy grey', how: { by: 'buying', product: 'mop' } },
  { id: 'midnight', name: 'Midnight', coat: 'Dark blue', how: { by: 'trials', wins: 4 } },
]

export function findDog(id: DogId): DogCoat {
  return DOGS.find(dog => dog.id === id) ?? DOGS[0]
}

export function hasNoAds(save: Save): boolean {
  return save.owned.includes('no_ads')
}

export function hasDog(save: Save, id: DogId): boolean {
  const { how } = findDog(id)
  switch (how.by) {
    case 'start':
      return true
    case 'field':
      return save.fields[how.field] !== undefined
    case 'buying':
      // Mist moves in with No ads as well.
      return save.owned.includes(how.product) || (id === 'mist' && hasNoAds(save))
    case 'trials':
      return save.trialsWon.length >= how.wins
  }
}

/** The dog that runs: the one picked, or Bess if that one is no longer theirs (a refund). */
export function dogOf(save: Save): DogId {
  return hasDog(save, save.dog) ? save.dog : 'bess'
}
