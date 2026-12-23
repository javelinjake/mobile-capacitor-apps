import type { ReactNode } from 'react'
import { useId } from 'react'
import { Icon } from '../sprites'

const amount = (value: number) => value.toLocaleString('en-GB')

/**
 * A stand's or a building's next level: always its price, with the coin, never what is missing in its place. When it
 * cannot be built yet, the reason sits under it in words (coins to go, or the build already going up), so a disabled
 * button never leaves the player guessing.
 */
export function BuildButton({ label, level, cost, details, short, busy, pending, hint, onBuild }: {
  /** What it builds, for the button's name: "the North Stand". */
  label: string
  level: number
  cost: number
  /** Extras before the price: coins an hour, how long it takes. */
  details: readonly string[]
  /** Coins still needed, counting the stadium's pile; 0 or less when it can be paid. */
  short: number
  /** The name of what is going up in the build slot, if anything is. */
  busy: string | null
  pending: boolean
  /** Its name for the hints, when one may point at it. */
  hint?: string
  onBuild: () => void
}) {
  const reasonId = useId()
  const reason: ReactNode = busy
    ? `One build at a time: the ${busy} is going up.`
    : short > 0
      ? `You need ${amount(short)} more coins.`
      : null
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        className="btn btn-outline h-auto min-h-11 flex-wrap gap-x-1.5 gap-y-0.5 px-2 py-1.5 leading-tight"
        aria-label={`Build ${label} to level ${level} for ${amount(cost)} coins`}
        aria-describedby={reason ? reasonId : undefined}
        data-hint={hint}
        disabled={pending || busy !== null || short > 0}
        onClick={onBuild}
      >
        {/* Says what pressing it does: four stands at level 1 each read "Build level 2", not a bare "Level 2" that looks
            like where they already are. */}
        {[level <= 1 ? 'Build' : `Build level ${level}`, ...details].join(' · ')}
        {' · '}
        <Icon path="icons/currency_coin.png" />
        {amount(cost)}
      </button>
      {reason ? <span id={reasonId} className="text-sm text-muted">{reason}</span> : null}
    </div>
  )
}
