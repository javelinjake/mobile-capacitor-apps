export type Weather = 'sun' | 'cloud' | 'rain'

/** A fortnight of English weather, over and over. */
const FORTNIGHT: readonly Weather[] = ['rain', 'cloud', 'sun', 'sun', 'rain', 'cloud', 'sun', 'cloud', 'rain', 'sun', 'cloud', 'sun', 'rain', 'sun']

/** What is on the other side of the glass. */
export const weatherOn = (day: number) => FORTNIGHT[(day - 1) % FORTNIGHT.length]!
