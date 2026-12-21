import type { OwnedCard, Player } from '@ld/pixel-pitch-core'
import { sellValue, toFielded } from '@ld/pixel-pitch-core'
import { useDialogFocus, useReducedEffects } from '@ld/react-utils'
import { useEffect, useRef } from 'react'
import { buzz } from '@/lib/haptics/haptics'
import { play } from '@/lib/sound/sound'
import { useGameConfig } from '../queries/use-game'
import { PlayerCard } from './PlayerCard'

export interface MergeOutcome {
  player: Player
  /** The card as it was, with its spare copies. */
  before: OwnedCard
  /** The same card a star higher, with the copies it spent gone. */
  after: OwnedCard
  inLineup: boolean
}

/** One line of what changed: a label, before → after, and the gain when there is one. */
function Change({ label, from, to, gain }: { label: string, from: string, to: string, gain?: string }) {
  return (
    <li className="flex items-baseline gap-2 border-t-2 border-slate py-1.5 first:border-t-0">
      <span className="flex-1 text-muted">{label}</span>
      <span className="tabular-nums">{from}</span>
      <span className="text-muted" aria-hidden="true">→</span>
      <span className="sr-only">to</span>
      <span className="text-primary tabular-nums">{to}</span>
      {gain ? <span className="w-12 text-right text-success tabular-nums">{gain}</span> : <span className="w-12" />}
    </li>
  )
}

/**
 * What a merge did: the same card, a star higher, and each thing that changed, before and after, including the spare
 * copies it spent. Nothing else moves: training is kept, and the card stays where it was in the lineup.
 */
export function MergedPop({ outcome, kit, onClose }: { outcome: MergeOutcome, kit: readonly [string, string], onClose: () => void }) {
  const config = useGameConfig()
  const reduced = useReducedEffects()
  const dialog = useRef<HTMLDivElement>(null)
  useDialogFocus(true, dialog, onClose)
  const { player, before, after, inLineup } = outcome
  const spent = before.copies - after.copies
  useEffect(() => {
    play('upgrade')
    buzz('success')
  }, [])
  const ratingBefore = toFielded(before, player, config).rating
  const ratingAfter = toFielded(after, player, config).rating

  return (
    <div ref={dialog} tabIndex={-1} className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 pp-overlay" role="dialog" aria-modal="true" aria-label="Merged">
      <div className="flex max-h-full w-full max-w-sm flex-col items-center gap-3 overflow-y-auto bg-base-100 p-5 shadow-[inset_0_0_0_3px_var(--color-primary)]" style={{ animation: reduced ? undefined : 'pp-card-in 280ms cubic-bezier(.2,.8,.2,1)' }}>
        <h2 className="text-2xl text-primary">Merged!</h2>
        <PlayerCard player={player} rating={ratingAfter} stars={after.stars} kit={kit} scale={3} />
        <span className="text-center">{`${spent} spare copies of ${player.name} went into one more star.`}</span>
        <ul className="w-full" aria-label="What changed">
          <Change label="Stars" from={'★'.repeat(before.stars)} to={'★'.repeat(after.stars)} />
          <Change label="Rating" from={String(ratingBefore)} to={String(ratingAfter)} gain={ratingAfter > ratingBefore ? `+${ratingAfter - ratingBefore}` : undefined} />
          <Change label="Spare copies" from={String(before.copies)} to={String(after.copies)} />
          <Change label="Training" from={`+${before.trained}`} to={`+${after.trained}`} />
        </ul>
        {after.trained > 0 ? <span className="text-center text-sm text-muted">Training is kept.</span> : null}
        <span className="text-center text-sm text-muted">{`Sells for ${sellValue(after, player, config).toLocaleString('en-GB')} coins, the same as before: merging never loses value.`}</span>
        {inLineup ? <span className="text-center text-sm text-success">Still in your lineup, in the same place.</span> : null}
        <button type="button" className="btn btn-primary h-12 w-full" onClick={onClose}>Nice</button>
      </div>
    </div>
  )
}
