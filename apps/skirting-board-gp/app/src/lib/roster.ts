import { houseWords } from './career/houses'

/** Each slot's car number, in slot order. A slot keeps its number for good (the spec's roster). */
export const ROSTER = ['04', '17', '23', '31', '08', '12', '55', '62', '09', '43', '70', '26', '38', '51', '66', '78', '82', '91', '96', '99'] as const

export function carNumber(slot: number): string {
  return ROSTER[slot % ROSTER.length]!
}

/** Even slots are sprinters, odd slots cruisers: the same pay, a different pace. */
export function carClass(slot: number): 'Sprinter' | 'Cruiser' {
  return slot % 2 === 0 ? 'Sprinter' : 'Cruiser'
}

/**
 * The three cars raced against on race day, quickest first. The first is the one to beat: Dot all season, and on tour
 * whoever lives in the house, in the same car. Marlow and Pip never miss a race.
 */
export const RIVALS = [
  { name: 'Dot', number: '71' },
  { name: 'Marlow', number: '88' },
  { name: 'Pip', number: '05' },
] as const

/** Their names in a house: 0 is home. */
export function rivalNames(house: number): readonly [string, string, string] {
  const [dot, marlow, pip] = RIVALS
  return [house === 0 ? dot.name : houseWords(house).driver, marlow.name, pip.name]
}
