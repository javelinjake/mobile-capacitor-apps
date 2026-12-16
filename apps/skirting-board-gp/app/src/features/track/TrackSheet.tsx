import type { LayoutId, Quantity } from '@ld/skirting-board-gp-core'
import { buildRoute, floorsFor, gateLaps, HOUSE, LAYOUTS, pointAt } from '@ld/skirting-board-gp-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { useMemo, useState } from 'react'
import { QuantityPicker, UpgradeCard } from '@/components/UpgradeCard'
import { BUILT_GATES, currentLayout, GATE_LABEL, LAYOUT_LABEL } from '@/lib/game/display'
import { BALANCE } from '@/lib/game/game'
import { useGame } from '@/lib/game/use-game'

/** The floor plan of a layout from above: the rooms it uses, the route, and the start line. */
function FloorPlan({ layout }: { layout: LayoutId }) {
  const { path, start, box } = useMemo(() => {
    const route = buildRoute(LAYOUTS[layout])
    const points: string[] = []
    for (let s = 0; s <= route.length; s += 0.05) {
      const point = pointAt(route, s)
      points.push(`${Math.round(point.x * 1000) / 1000},${Math.round(point.z * 1000) / 1000}`)
    }
    const floors = floorsFor(layout, HOUSE)
    const x0 = Math.min(...floors.map(floor => floor.x0))
    const x1 = Math.max(...floors.map(floor => floor.x1))
    return { path: `M${points.join('L')}Z`, start: pointAt(route, 0), box: { x0, x1, z0: 0, z1: floors[0]!.z1 } }
  }, [layout])
  const floors = floorsFor(layout, HOUSE)
  return (
    <svg viewBox={`${box.x0 - 0.1} ${box.z0 - 0.1} ${box.x1 - box.x0 + 0.2} ${box.z1 - box.z0 + 0.2}`} className="h-40 w-full" role="img" aria-label={`Floor plan: ${LAYOUT_LABEL[layout]}`}>
      {floors.map(floor => (
        <rect key={floor.id} x={floor.x0} y={floor.z0} width={floor.x1 - floor.x0} height={floor.z1 - floor.z0} fill="var(--color-grid)" stroke="var(--color-keyline)" strokeWidth="0.02" />
      ))}
      {HOUSE.obstacles.filter(box => !box.id.includes('wall') && !box.id.endsWith('-leg')).map(box => (
        <rect key={`${box.id}-${box.x0}-${box.z0}`} x={box.x0} y={box.z0} width={box.x1 - box.x0} height={box.z1 - box.z0} fill="none" stroke="var(--color-construction)" strokeWidth="0.015" />
      ))}
      <path d={path} fill="none" stroke="var(--color-secondary)" strokeWidth="0.09" strokeLinejoin="round" />
      <circle cx={start.x} cy={start.z} r="0.07" fill="var(--color-primary)" />
    </svg>
  )
}

/** The circuit: where it runs now, what the next team laps open, and the track upgrade. */
export function TrackSheet() {
  const view = useGame()
  const [quantity, setQuantity] = useState<Quantity>(1)
  const { economy } = view.save
  const layout = currentLayout(economy, BALANCE)
  const upcoming = BALANCE.gates
    .map((gate, index) => ({ ...gate, index }))
    .filter(gate => gate.index > economy.run.stage)
    .slice(0, 3)

  return (
    <div className="flex flex-col gap-3">
      <section className="sb-panel flex flex-col gap-2 p-3" aria-labelledby="plan-title">
        <h3 id="plan-title" className="text-lg font-bold">{LAYOUT_LABEL[layout]}</h3>
        <FloorPlan layout={layout} />
      </section>

      <section className="flex flex-col gap-1.5" aria-labelledby="next-title">
        <h3 id="next-title" className="ld-label text-sm text-base-content/70">Coming up</h3>
        <ul className="sb-panel divide-y divide-base-300">
          {upcoming.length === 0
            ? <li className="px-3 py-2 text-sm">Every room in this house is open.</li>
            : upcoming.map(gate => (
                <li key={gate.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <span className="flex flex-col">
                    <span>{GATE_LABEL[gate.id] ?? gate.id}</span>
                    <span className="text-xs text-base-content/70">
                      {gate.id === 'moving_day'
                        ? 'Moving Day'
                        : `${gate.field} cars${BUILT_GATES.has(gate.id) ? '' : ' · room drawn in a later build'}`}
                    </span>
                  </span>
                  <span className="sb-num text-sm">{`${formatNumber(gateLaps(economy, BALANCE, gate.index))} laps`}</span>
                </li>
              ))}
        </ul>
      </section>

      <QuantityPicker value={quantity} onChange={setQuantity} />
      <UpgradeCard state={economy} id="track" quantity={quantity} />
    </div>
  )
}
