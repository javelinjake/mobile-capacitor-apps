import type { Quantity } from '@ld/skirting-board-gp-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { QuantityPicker, UpgradeCard } from '@/components/UpgradeCard'
import { formatLapTime, nextGate } from '@/lib/game/display'
import { BALANCE } from '@/lib/game/game'
import { useGame } from '@/lib/game/use-game'
import { useHouse } from '@/lib/house-context'
import { carClass, carNumber } from '@/lib/roster'

/** The team: the two upgrades every car shares, and each car with its pace and laps. Tap Follow to watch one. */
export function GarageSheet() {
  const view = useGame()
  const { follow, setFollow } = useHouse()
  const [quantity, setQuantity] = useState<Quantity>(1)
  const { economy } = view.save
  const { run } = economy
  const gate = nextGate(economy, BALANCE)
  const nextCars = gate ? BALANCE.gates[run.stage + 1]!.field - run.phase.length : 0

  return (
    <div className="flex flex-col gap-3">
      <QuantityPicker value={quantity} onChange={setQuantity} />
      <UpgradeCard state={economy} id="motor" quantity={quantity} />
      <UpgradeCard state={economy} id="sponsor" quantity={quantity} />

      <section className="flex flex-col gap-1.5" aria-labelledby="cars-title">
        <div className="flex items-baseline justify-between">
          <h3 id="cars-title" className="ld-label text-sm text-base-content/70">Cars</h3>
          <span className="sb-num text-xs text-base-content/70">{`${run.phase.length} of ${BALANCE.maxField}`}</span>
        </div>
        <ul className="sb-panel divide-y divide-base-300">
          {run.phase.map((phase, slot) => (
            <li key={carNumber(slot)} className="flex items-center gap-3 px-3 py-2">
              <span className="sb-num w-10 text-lg">{`#${carNumber(slot)}`}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm">{carClass(slot)}</span>
                <span className="sb-num text-xs text-base-content/70">
                  {phase < 0 ? 'In the pits' : `${formatLapTime(BALANCE.lapWork / view.rates[slot]!)} s · ${formatNumber(run.slotLaps[slot]!)} laps`}
                </span>
              </span>
              <button type="button" className={`btn btn-sm ${follow === slot ? 'btn-secondary' : 'btn-outline'}`} aria-pressed={follow === slot} onClick={() => setFollow(follow === slot ? null : slot)}>
                {follow === slot ? 'Following' : 'Follow'}
              </button>
            </li>
          ))}
        </ul>
        {gate && nextCars > 0
          ? <p className="text-sm text-base-content/70">{`${nextCars} more ${nextCars === 1 ? 'car joins' : 'cars join'} at ${formatNumber(gate.target)} team laps.`}</p>
          : null}
      </section>
    </div>
  )
}
