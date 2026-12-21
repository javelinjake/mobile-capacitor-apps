import type { SigningBand } from '@ld/undisclosed-fee-core'

/**
 * The grid colour for a band, on one scale from cheap to dear, so the colour always says "better" the same way:
 * Free, Steal and Bargain in the accent; a Solid buy plain; Big money and Marquee dimmed; a panic buy red.
 */
export function bandTone(band: SigningBand): 'primary' | 'error' | 'muted' | 'base' {
  if (band === 'panic')
    return 'error'
  if (band === 'free' || band === 'steal' || band === 'bargain')
    return 'primary'
  if (band === 'solid')
    return 'base'
  return 'muted'
}
