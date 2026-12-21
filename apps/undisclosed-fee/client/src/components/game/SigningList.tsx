import type { MissView, SigningBand } from '@ld/undisclosed-fee-core'
import { RankList, RankRow } from '@ld/mobile-ui'
import { bandLabel, formatFee } from '@ld/undisclosed-fee-core'
import { gameConfig } from '../../config/client'
import { Fee } from './Fee'

export interface SigningLine {
  /** The question, 0-based. */
  index: number
  /** Who was signed; null when there was no answer. */
  name: string | null
  fee: number
  band: SigningBand
  miss?: MissView | null
}

/**
 * A player's five signings, one row a question: who, the band (and the miss's tag), and the fee. `onSelect` makes
 * each row a button. Used for your own window and for a mate's answers.
 */
export function SigningList({ label, signings, compact = false, onSelect, selectHint = '' }: {
  label: string
  signings: SigningLine[]
  compact?: boolean
  onSelect?: (index: number) => void
  /** Ends each row's accessible name when rows are buttons ("See every answer"). */
  selectHint?: string
}) {
  return (
    <RankList label={label}>
      {signings.map((signing, order) => (
        <RankRow
          key={signing.index}
          rank={signing.index + 1}
          delay={100 + order * 110}
          compact={compact}
          title={<span className={`ld-display leading-none ${compact ? 'text-xl' : 'text-2xl'}`}>{signing.name ?? 'No answer'}</span>}
          subtitle={<span className="ld-label">{signing.miss ? `${bandLabel(signing.band, gameConfig())} · ${signing.miss.tag}` : bandLabel(signing.band, gameConfig())}</span>}
          value={<Fee fee={signing.fee} band={signing.band} className={compact ? 'text-2xl' : 'text-3xl'} />}
          onSelect={onSelect ? () => onSelect(signing.index) : undefined}
          selectLabel={`Question ${signing.index + 1}: ${signing.name ?? 'no answer'}, ${formatFee(signing.fee)}${signing.miss ? `. ${signing.miss.line}` : ''}. ${selectHint}`.trim()}
        />
      ))}
    </RankList>
  )
}
