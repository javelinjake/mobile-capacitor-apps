import type { DigState } from '@ld/down-tools-core'
import { BALANCE, hurrySpeed, priceNow, steadyPower } from '@ld/down-tools-core'
import { formatLarge } from '@ld/utils/number/format-large'
import { formatNumber } from '@ld/utils/number/format-number'

/** Money: pence under a pound, two places while it is small, and three figures after that. */
export function money(value: number, round: 'down' | 'up' = 'down'): string {
  if (value < 1) {
    const pence = round === 'up' ? Math.ceil(value * 100) : Math.floor(value * 100)
    return pence >= 100 ? '£1.00' : `${formatNumber(pence)}p`
  }
  if (value < 100) {
    const pence = (round === 'up' ? Math.ceil(value * 100 - 1e-9) : Math.floor(value * 100 + 1e-9)) / 100
    return `£${formatNumber(pence, { decimals: 2 })}`
  }
  return `£${formatLarge(value, { round })}`
}

/** A price, whole pounds from a tenner up, never looking less than it is. */
export function price(value: number): string {
  return value >= 10 ? `£${formatLarge(value, { round: 'up' })}` : money(value, 'up')
}

/** A multiplier: ×1.5, ×2, ×3.25. */
export function times(value: number): string {
  return `×${formatNumber(value, { decimals: 2, trim: true })}`
}

/** How deep: metres to a kilometre, then kilometres. */
export function metres(value: number): string {
  if (value < 10)
    return `${formatNumber(value, { decimals: 1 })} m`
  if (value < 1000)
    return `${formatNumber(Math.floor(value))} m`
  const km = value / 1000
  return `${formatNumber(km, { decimals: km < 10 ? 2 : km < 100 ? 1 : 0 })} km`
}

/** What is coming in, in a second, with the hurry bar where it is now. */
export function income(dig: DigState): number {
  return steadyPower(dig, BALANCE) * hurrySpeed(dig, BALANCE) * priceNow(dig, BALANCE)
}

/** "3 hours and 20 minutes". */
export function duration(ms: number): string {
  const minutes = Math.max(1, Math.round(ms / 60_000))
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  const say = (count: number, what: string) => `${formatNumber(count)} ${what}${count === 1 ? '' : 's'}`
  if (hours === 0)
    return say(rest, 'minute')
  return rest === 0 ? say(hours, 'hour') : `${say(hours, 'hour')} and ${say(rest, 'minute')}`
}
