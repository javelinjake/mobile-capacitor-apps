/** How numbers are written. Always rounded down, so nobody sees a price they can't pay yet. */

const MILLION = 1_000_000
const BILLION = 1_000_000_000
/** Prices are short from here. */
const SHORT_PRICE_FROM = 10_000
/** Money shows its pennies below this. */
const PENNIES_BELOW = 100

export interface NumberStyle {
  /** £84,000 and never £84k. */
  plain?: boolean
}

/** 70,000,001 */
export function inFull(value: number): string {
  return Math.floor(value).toLocaleString('en-GB')
}

/** 1,840,000 in millions is "1.8", and 18,000,000 is "18". */
function inUnits(value: number, unit: number): string {
  const tenths = Math.floor(value / (unit / 10))
  return tenths >= 1000 || tenths % 10 === 0 ? inFull(tenths / 10) : `${Math.floor(tenths / 10)}.${tenths % 10}`
}

function bigNumber(value: number): string {
  if (value >= BILLION)
    return `${inUnits(value, BILLION)}bn`
  return value >= MILLION ? `${inUnits(value, MILLION)}m` : inFull(value)
}

/** People waiting: 24,102, and 3.2m after a million. */
export function writePeople(people: number): string {
  return bigNumber(people)
}

/** Money in the tin: £4.40, £84,163, £1.8bn. */
export function writeMoney(money: number): string {
  if (money >= PENNIES_BELOW)
    return `£${bigNumber(money)}`
  const pennies = Math.floor(money * 100 + 1e-6)
  return `£${Math.floor(pennies / 100)}.${String(pennies % 100).padStart(2, '0')}`
}

/** A price: £8,400, £84k, £1.8m. */
export function writePrice(price: number, { plain = false }: NumberStyle = {}): string {
  if (price >= SHORT_PRICE_FROM && price < MILLION && !plain)
    return `£${inUnits(price, 1000)}k`
  return `£${bigNumber(price)}`
}

/** People joining: "1 / 8 s" when it's slower than one a second, then "2.4 / s" and "33 / s". */
export function writeArrivals(arrivals: number): string {
  if (arrivals <= 0)
    return '0 / s'
  const secondsEach = Math.round(1 / arrivals)
  if (arrivals < 1 && secondsEach > 1)
    return `1 / ${secondsEach} s`
  if (arrivals >= 10 || arrivals < 1)
    return `${bigNumber(Math.max(1, arrivals))} / s`
  return `${inUnits(arrivals, 1)} / s`
}

/** What a tap brought: "+1 joined", "+1,666 joined". */
export function writeJoined(people: number): string {
  return `+${writePeople(people)} joined`
}

/** What an upgrade does, to the nearest half below: 2.05 times is "×2" and 1.55 is "×1.5". */
export function writeEffect(times: number): string {
  return `×${Math.floor(times * 2) / 2}`
}

/** How many times faster: 1.38 is "1.3". */
export function writeTimes(times: number): string {
  // A hair is added, so that 1.2 worked out as 1.1999999 is still 1.2.
  const tenths = Math.floor(times * 10 + 1e-6)
  return `${Math.floor(tenths / 10)}.${tenths % 10}`
}
