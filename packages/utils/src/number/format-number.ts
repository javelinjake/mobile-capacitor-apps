// Numbers for people to read: one way to round and print them in every app, so a screen never shows float noise
// (6.5999999999999994) and the same kind of number looks the same everywhere.

import { roundTo } from './round-to'

const MINUS = '−'

export interface FormatNumberOptions {
  /** Places after the point. Default 0. */
  decimals?: number
  /** Drop trailing zeros (6.50 → 6.5, 6.00 → 6). Default false, so a column of numbers lines up. */
  trim?: boolean
  locale?: string
}

/** Rounds to `decimals` and adds `0` so that −0 prints as 0. */
function rounded(value: number, decimals: number) {
  return roundTo(value, decimals) + 0
}

function digits(value: number, { decimals = 0, trim = false, locale = 'en-GB' }: FormatNumberOptions) {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: trim ? 0 : decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(rounded(value, decimals)))
}

/** A number rounded to `decimals` places, with thousands separators and a true minus sign: 1234.5 → "1,234.5". */
export function formatNumber(value: number, options: FormatNumberOptions = {}): string {
  const shown = rounded(value, options.decimals ?? 0)
  return `${shown < 0 ? MINUS : ''}${digits(value, options)}`
}

/** A number with its sign always shown: "+6", "−6.6", or "0" when it rounds to nothing. */
export function formatSigned(value: number, options: FormatNumberOptions = {}): string {
  const shown = rounded(value, options.decimals ?? 0)
  return `${shown > 0 ? '+' : shown < 0 ? MINUS : ''}${digits(value, options)}`
}

/**
 * `a − b` with its sign, worked out from the numbers as they are shown, so the three numbers on a screen always add
 * up: 88.6 against 82 at one place is "+6.6", never "+6.5999999999999994".
 */
export function formatSignedDiff(a: number, b: number, options: FormatNumberOptions = {}): string {
  const decimals = options.decimals ?? 0
  return formatSigned(rounded(a, decimals) - rounded(b, decimals), options)
}

export interface FormatPercentOptions extends FormatNumberOptions {
  /** Show "+" before a rise (for bonuses: "+5% attack"). */
  signed?: boolean
}

/**
 * A fraction as a percentage: 0.87 → "87%". Whole percent unless `decimals` says otherwise. A chance that is not zero
 * never shows as "0%" ("<1%"), and one that is not certain never shows as "100%" (">99%"), so the words match the
 * odds.
 */
export function formatPercent(fraction: number, options: FormatPercentOptions = {}): string {
  const { signed = false, ...rest } = options
  const decimals = rest.decimals ?? 0
  const percent = fraction * 100
  const step = 10 ** -decimals
  const shown = rounded(percent, decimals)
  const sign = signed && shown > 0 ? '+' : ''
  if (percent > 0 && percent < 100 && shown === 0)
    return `${sign}<${digits(step, { ...rest, trim: true })}%`
  if (percent > 0 && percent < 100 && shown === 100)
    return `>${digits(100 - step, { ...rest, trim: true })}%`
  return `${signed ? formatSigned(percent, rest) : formatNumber(percent, rest)}%`
}
