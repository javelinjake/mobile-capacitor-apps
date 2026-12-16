import type { EconomyState, Quantity, UpgradeId } from '@ld/skirting-board-gp-core'
import { SegmentedControl } from '@ld/mobile-ui'
import { carRate, lapValue, quote } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { useRef } from 'react'
import { haptics } from '@/lib/feedback'
import { formatLapTime, roman, UPGRADE_HINT, UPGRADE_LABEL } from '@/lib/game/display'
import { BALANCE, game } from '@/lib/game/game'

const QUANTITY_OPTIONS = [
  { value: '1', label: '×1' },
  { value: '10', label: '×10' },
  { value: '25', label: '×25' },
  { value: 'max', label: 'MAX' },
]

export function QuantityPicker({ value, onChange }: { value: Quantity, onChange: (quantity: Quantity) => void }) {
  return (
    <SegmentedControl
      label="How many levels to buy"
      variant="blocks"
      options={QUANTITY_OPTIONS}
      value={String(value)}
      onChange={next => onChange(next === 'max' ? 'max' : Number(next) as Quantity)}
    />
  )
}

function withLevel(state: EconomyState, id: UpgradeId, level: number): EconomyState {
  return { ...state, run: { ...state.run, level: { ...state.run.level, [id]: level } } }
}

/** What the upgrade changes, before and after: car 04's lap for the motor, a lap's pay for the others. */
function effect(state: EconomyState, id: UpgradeId, toLevel: number): { label: string, before: string, after: string } {
  const after = withLevel(state, id, toLevel)
  if (id === 'motor') {
    return {
      label: 'Car #04 lap',
      before: `${formatLapTime(BALANCE.lapWork / carRate(state, BALANCE, 0))} s`,
      after: `${formatLapTime(BALANCE.lapWork / carRate(after, BALANCE, 0))} s`,
    }
  }
  return { label: 'Each lap pays', before: formatNumber(lapValue(state, BALANCE)), after: formatNumber(lapValue(after, BALANCE)) }
}

/**
 * One upgrade: its level, what the next levels change, and a buy button for the chosen quantity at its real price.
 * Buys the affordable part of what was asked for, at the price on the button when the press began.
 */
export function UpgradeCard({ state, id, quantity }: { state: EconomyState, id: UpgradeId, quantity: Quantity }) {
  const shown = quote(state, BALANCE, id, quantity)
  const pressed = useRef<{ fromLevel: number, total: number } | null>(null)
  const { cap, unlockLaps } = BALANCE.upgrades[id]
  const buying = Math.max(shown.count, 1)
  const change = shown.capped ? null : effect(state, id, Math.min(cap, shown.fromLevel + buying))

  const buy = () => {
    const expect = pressed.current ?? { fromLevel: shown.fromLevel, total: shown.total }
    pressed.current = null
    const result = game.purchase(id, quantity, expect)
    if (result.ok)
      haptics.buzz('success')
  }

  return (
    <article className="sb-panel flex flex-col gap-2 p-3" aria-labelledby={`upgrade-${id}`} data-testid={`upgrade-${id}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 id={`upgrade-${id}`} className="text-xl font-bold">{shown.fromLevel > 0 ? `${UPGRADE_LABEL[id]} ${roman(shown.fromLevel)}` : UPGRADE_LABEL[id]}</h3>
        <span className="sb-num text-xs text-base-content/70">{`Level ${shown.fromLevel}/${cap}`}</span>
      </div>
      <p className="text-sm text-base-content/80">{UPGRADE_HINT[id]}</p>
      {change
        ? (
            <p className="sb-num text-sm">
              <span className="text-base-content/70">{`${change.label} `}</span>
              {`${change.before} → `}
              <span className="text-secondary">{change.after}</span>
            </p>
          )
        : null}
      {shown.locked
        ? <p className="text-sm text-base-content/70">{`Opens at ${formatNumber(unlockLaps)} team laps.`}</p>
        : shown.capped
          ? <p className="text-sm text-base-content/70">Fully upgraded in this house.</p>
          : (
              <button
                type="button"
                className="btn btn-primary sb-clip justify-between"
                disabled={shown.count === 0}
                onPointerDown={() => {
                  pressed.current = { fromLevel: shown.fromLevel, total: shown.total }
                }}
                onClick={buy}
              >
                <span>{shown.count === 0 ? `Next level ${formatCompact(shown.nextPrice ?? 0, { round: 'up' })}` : `Buy ${shown.count} → ${roman(shown.fromLevel + shown.count)}`}</span>
                <span className="sb-num" aria-label={`${formatNumber(shown.total)} credits`}>{shown.count === 0 ? '' : formatCompact(shown.total, { round: 'up' })}</span>
              </button>
            )}
    </article>
  )
}
