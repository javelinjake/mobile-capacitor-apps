import { formatNumber } from '@ld/utils/number/format-number'

/** Amounts, written the way the game writes them. */

const toPlaces = (value: number, places: number) => formatNumber(value, { decimals: places })

/** Frequency and power are always to one place: "49.7", "8.0". */
export const oneDecimal = (value: number) => toPlaces(value, 1)

/** "£1.05m". */
export const millions = (value: number) => `£${toPlaces(value, 2)}m`

/** "5,970 tonnes". */
export const tonnes = (value: number) => `${formatNumber(value)} ${value === 1 ? 'tonne' : 'tonnes'}`

/** "Half-time", from "half-time". */
export const asLabel = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)
