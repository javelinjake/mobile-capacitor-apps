import type { SigningBand } from '@ld/undisclosed-fee-core'
import { formatFee } from '@ld/undisclosed-fee-core'
import { bandTone } from '../../lib/game/band-tone'

const TEXT = {
  primary: 'text-primary',
  base: '',
  muted: 'text-base-content/55',
  error: 'bg-error px-2 text-error-content',
} as const

/** A fee on the same scale as the answers grid: cheap ones in the accent, dear ones dimmed, a panic buy on red. */
export function Fee({ fee, band, className = '' }: { fee: number, band?: SigningBand, className?: string }) {
  return <span className={`ld-display ld-tabular ${band ? TEXT[bandTone(band)] : ''} ${className}`}>{formatFee(fee)}</span>
}
