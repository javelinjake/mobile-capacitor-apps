import { award, awardLaps, gateLaps } from '@ld/skirting-board-gp-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { BALANCE } from '@/lib/game/game'
import { useGame } from '@/lib/game/use-game'

/**
 * Moving Day, as a preview: what a move would pay now, what the next blueprint needs, and what resets and what stays.
 * Moving itself comes in a later build, so the button says so instead of acting.
 */
export function MovingSheet() {
  const view = useGame()
  const { economy } = view.save
  const { laps } = economy.run
  const opensAt = gateLaps(economy, BALANCE, BALANCE.gates.length - 1)
  const now = award(economy, BALANCE)
  const next = now < BALANCE.moving.maxAward ? awardLaps(economy, BALANCE, now + 1) : null

  return (
    <div className="flex flex-col gap-3">
      <section className="sb-panel flex flex-col gap-2 p-3" aria-labelledby="move-now">
        <h3 id="move-now" className="text-lg font-bold">This house</h3>
        <dl className="grid grid-cols-2 gap-2">
          <div className="border border-keyline/60 p-2">
            <dt className="text-xs text-base-content/70">Team laps</dt>
            <dd className="sb-num text-xl">{formatNumber(laps)}</dd>
          </div>
          <div className="border border-keyline/60 p-2">
            <dt className="text-xs text-base-content/70">A move pays</dt>
            <dd className="sb-num text-xl">{`${now} ${now === 1 ? 'blueprint' : 'blueprints'}`}</dd>
          </div>
        </dl>
        <p className="text-sm">
          {laps < opensAt
            ? `You can move at ${formatNumber(opensAt)} team laps. Keep racing as long as you like after that.`
            : next !== null
              ? `The next blueprint comes at ${formatNumber(next)} team laps.`
              : 'This house pays the most blueprints a move can.'}
        </p>
      </section>

      <section className="grid grid-cols-2 gap-2" aria-label="What moving changes">
        <div className="sb-panel p-3">
          <h3 className="ld-label mb-1 text-sm text-base-content/70">Starts again</h3>
          <ul className="list-disc pl-4 text-sm">
            <li>Credits</li>
            <li>Upgrades</li>
            <li>Rooms and cars</li>
          </ul>
        </div>
        <div className="sb-panel p-3">
          <h3 className="ld-label mb-1 text-sm text-base-content/70">You keep</h3>
          <ul className="list-disc pl-4 text-sm">
            <li>Blueprints</li>
            <li>Research</li>
            <li>A bonus on every lap</li>
          </ul>
        </div>
      </section>

      <button type="button" className="btn sb-clip" disabled>Moving house comes in the next build</button>
    </div>
  )
}
