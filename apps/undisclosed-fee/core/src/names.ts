/**
 * British English alphabetical order. `localeCompare` with no locale uses the device's, so a league table or a list
 * of answers would sort differently on a phone set to Swedish and on the server: every list sorts with this.
 */
const COLLATOR = new Intl.Collator('en-GB')

export function compareNames(a: string, b: string): number {
  return COLLATOR.compare(a, b)
}
