import type { UpgradeId } from '@ld/skirting-board-gp-core'
import type { GameView } from '@/lib/game/session'
import { award, gateLaps, recommend } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { useRef } from 'react'
import { useNavigate } from 'react-router'
import { haptics } from '@/lib/feedback'
import { formatDuration, nextGate, roman, UPGRADE_LABEL } from '@/lib/game/display'
import { BALANCE, game } from '@/lib/game/game'
import { CoinIcon } from './icons'

/**
 * The one yellow button: the upgrade that helps most now, at its real price, bought in one tap. With nothing to
 * afford it says what is next and when; with every upgrade at its cap it points at the next room or Moving Day.
 */
export function PrimaryAction({ view }: { view: GameView }) {
  const navigate = useNavigate()
  const { economy } = view.save
  const canMove = economy.run.laps >= gateLaps(economy, BALANCE, BALANCE.gates.length - 1) && award(economy, BALANCE) > 0
  const next = recommend(economy, BALANCE, canMove)
  // The level and price shown when the press began: a purchase answers what the player saw, not what has moved since.
  const shown = useRef<{ id: UpgradeId, fromLevel: number, total: number } | null>(null)

  if (next.kind === 'focus') {
    const gate = nextGate(economy, BALANCE)
    const label = next.target === 'moving-day'
      ? 'Moving Day is ready'
      : gate ? `Next: ${gate.label} at ${formatNumber(gate.target)} laps` : 'Every upgrade bought'
    return (
      <button type="button" className="btn btn-lg sb-clip w-full border-0 bg-base-300 text-base-content" onClick={() => void navigate(next.target === 'moving-day' ? '/moving' : '/track', { replace: true })}>
        {label}
      </button>
    )
  }

  const level = economy.run.level[next.id]
  const title = `${UPGRADE_LABEL[next.id]} ${roman(level + 1)}`
  const waiting = next.kind === 'wait'
  const buy = () => {
    const { id, ...expect } = shown.current ?? { id: next.id, fromLevel: level, total: next.price }
    shown.current = null
    const result = game.purchase(id, 1, expect)
    if (result.ok)
      haptics.buzz('success')
  }

  return (
    <button
      type="button"
      data-testid="primary-action"
      className={`btn btn-lg sb-clip w-full justify-between border-0 px-5 ${waiting ? 'bg-base-300 text-base-content' : 'btn-primary'}`}
      aria-disabled={waiting}
      onPointerDown={() => {
        shown.current = { id: next.id, fromLevel: level, total: next.price }
      }}
      onClick={waiting ? undefined : buy}
    >
      <span className="truncate text-xl font-bold">
        {waiting
          ? `${title} in ${Number.isFinite(next.etaMs) ? formatDuration(next.etaMs) : '…'}`
          : `Upgrade ${UPGRADE_LABEL[next.id].toLowerCase()} ${roman(level + 1)}`}
      </span>
      <span className="flex shrink-0 items-center gap-1.5 border-l border-current/30 pl-4">
        <CoinIcon className="size-6" />
        <span className="sb-num text-xl" aria-label={`${formatNumber(next.price)} credits`}>{formatCompact(next.price, { round: 'up' })}</span>
      </span>
    </button>
  )
}
