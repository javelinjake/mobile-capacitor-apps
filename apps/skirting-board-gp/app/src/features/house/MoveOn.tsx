import type { EconomyState, MoveOnResult } from '@ld/skirting-board-gp-core'
import { goldsHere, placeOf, racesHere } from '@ld/skirting-board-gp-core'
import { ConfirmDialog } from '@ld/ui'
import { formatNumber } from '@ld/utils/number/format-number'
import { HOUSE_COUNT, houseWords } from '@/lib/career/houses'
import { haptics } from '@/lib/feedback'
import { game } from '@/lib/game/game'
import { playSound } from '@/lib/sounds'

/** The way out of a house that is won. `from` is the house being left, 0 for home. */
export function MoveOnButton({ from, onAsk }: { from: number, onAsk: (from: number) => void }) {
  const next = from + 1
  const { name } = houseWords(next)
  const [title, detail] = from === 0
    ? ['Go on tour', `${formatNumber(HOUSE_COUNT)} houses, three years. Dot has the van running`]
    : from === HOUSE_COUNT
      ? ['Go round again', `Every house is won. Back to ${name}`]
      : [`Go to ${name}`, `House ${formatNumber(next)}${next <= HOUSE_COUNT ? ` of ${formatNumber(HOUSE_COUNT)}` : ''}. This one is won`]
  return (
    <button type="button" data-press data-testid="move-on" className="sb-clip sb-ready flex h-full w-full flex-col justify-center gap-1 bg-primary px-3 text-left text-primary-content" onClick={() => onAsk(from)}>
      <span className="truncate text-xl font-bold leading-none -my-0.5 py-0.5">{title}</span>
      <span className="block truncate text-sm leading-tight">{detail}</span>
    </button>
  )
}

/** What goes and what comes along, before anything happens. The screen keeps `from`, so Back closes this like anything else in front. */
export function MoveOnDialog({ economy, from, onClose, onMoved }: {
  economy: EconomyState
  /** The house the player asked to leave, or null while they have not. */
  from: number | null
  onClose: () => void
  /** The team is in the next house: what it won by leaving the last one. */
  onMoved: (reward: Extract<MoveOnResult, { ok: true }>['reward']) => void
}) {
  const races = racesHere(placeOf(economy)).length
  const golds = goldsHere(economy)
  const left = golds < races ? ` You have ${formatNumber(golds)} of ${formatNumber(races)} golds in this house, and cannot come back for the rest.` : ''
  return (
    <ConfirmDialog
      open={from !== null}
      title={from === 0 ? 'Go on tour?' : 'Leave this house?'}
      body={from === 0
        ? 'Your coins, parts and extra cars stay at home. Your medals, your car, what the rooms have won and every blueprint your laps are worth come with you. You can still run the season\'s races on tour.'
        : `Your coins, parts and extra cars stay here. Your gadgets, cogs, car and blueprints come with you.${left}`}
      confirmLabel={from === 0 ? 'Go on tour' : 'Move on'}
      onCancel={onClose}
      onConfirm={() => {
        onClose()
        const moved = from === null ? null : game.moveOn(from)
        if (!moved?.ok)
          return
        playSound('build')
        haptics.buzz('success')
        onMoved(moved.reward)
      }}
    />
  )
}
