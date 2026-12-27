import { told } from '@ld/little-fixing-core'

/** The same thing twice is “Cable clips 1” and “Cable clips 2”, so that nobody has to guess which is which. */
export function namesFor(names: readonly string[]): string[] {
  return names.map((name, index) => {
    const same = names.filter(other => other === name).length
    return same > 1 ? `${name} ${names.slice(0, index + 1).filter(other => other === name).length}` : name
  })
}

/** “6 hours”, or “4h48”. In words that would go on to a second line on the smallest phone, and the picture over it would change size. */
export const hoursOnOneLine = (minutes: number): string => minutes % 60 === 0 ? told.howLong(minutes) : hoursInShort(minutes)

/** “3h”, or “1h20”: a time short enough to go on the end of the printer’s rail. */
export function hoursInShort(minutes: number): string {
  const [hours, rest] = [Math.floor(minutes / 60), minutes % 60]
  return hours === 0 ? `${rest}m` : `${hours}h${rest === 0 ? '' : `${rest}`.padStart(2, '0')}`
}
