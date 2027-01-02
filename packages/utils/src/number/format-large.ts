import type { FormatCompactOptions } from './format-number'
import { formatCompact } from './format-number'

/** What `formatCompact` runs out at: Q, for 10^15. */
const COMPACT_TOP = 1e18
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'

/** aa, ab, … az, ba, … zz: two letters for each thousand past 10^15. */
function suffix(step: number): string {
  return `${LETTERS[Math.floor(step / 26) % 26]}${LETTERS[step % 26]}`
}

/**
 * `formatCompact` for a game whose numbers never stop: the same three figures, and past `Q` two letters that go up
 * with every thousand, `1.23aa` (10^18), `45.6ab`, `789ac`. Good to 10^300 or so, past which a number is no longer a
 * number. Takes what is not whole too, rounding the same way.
 */
export function formatLarge(value: number, options: FormatCompactOptions = {}): string {
  const up = options.round === 'up'
  const size = Math.abs(value)
  if (size < COMPACT_TOP)
    return formatCompact(up ? Math.ceil(value) : Math.floor(value), options)
  let step = Math.floor(Math.log10(size) / 3) - 6
  // The logarithm can be a hair out either way on the edge of a thousand.
  if (size >= 1000 ** (step + 7))
    step++
  else if (size < 1000 ** (step + 6))
    step--
  const figures = size / 1000 ** (step + 6)
  const decimals = figures >= 100 ? 0 : figures >= 10 ? 1 : 2
  const scale = 10 ** decimals
  // A hair under the next figure is the next figure, not a whole one short.
  const shown = (up ? Math.ceil(figures * scale - 1e-9) : Math.floor(figures * scale + 1e-9)) / scale
  const text = shown >= 1000 ? `1.00${suffix(step + 1)}` : `${shown.toFixed(decimals)}${suffix(step)}`
  return value < 0 ? `−${text}` : text
}
