import type { DigState } from '@ld/down-tools-core'
import { BALANCE, CREW_IDS, gearAt, hurrySpeed } from '@ld/down-tools-core'
import { times } from '@/lib/game/display'
import { HURRY_NAMES } from '@/lib/words/work'

/** Hazard tape that fills as you tap. The fuller it is, the faster everybody goes. */
export function HurryBar({ dig }: { dig: DigState }) {
  const { full, gears } = BALANCE.hurry
  const gear = gearAt(BALANCE, dig.hurry)
  const share = dig.hurry / full
  return (
    <div
      className="relative h-8 shrink-0 overflow-hidden border-y-2 border-neutral bg-base-300"
      role="progressbar"
      aria-label={`${HURRY_NAMES[gear]}, everybody digs ${times(hurrySpeed(dig, BALANCE))}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(share * 100)}
      data-testid="hurry"
      data-gear={gear}
    >
      <span className="dt-tape dt-fill absolute inset-y-0 left-0" data-gear={gear} style={{ width: `${share * 100}%` }} />
      {gears.slice(1).map(({ from }) => <span key={from} className="absolute inset-y-0 w-0.5 bg-base-content/50" style={{ left: `${from / full * 100}%` }} />)}
      <span className="absolute inset-y-0 left-2 flex items-center" aria-hidden="true">
        <span className="rounded-md bg-neutral px-2 py-0.5 text-base font-extrabold leading-tight">{HURRY_NAMES[gear]}</span>
      </span>
      <span className="absolute inset-y-0 right-2 flex items-center" aria-hidden="true">
        <span className={`dt-num rounded-md px-2 py-0.5 text-base font-extrabold leading-tight ${gear > 0 ? 'bg-primary text-primary-content' : 'bg-neutral'}`}>
          {gear > 0 ? `${times(hurrySpeed(dig, BALANCE))} speed` : CREW_IDS.some(id => dig.crew[id] > 0) ? 'Tap to hurry them up' : 'Tap to hurry up'}
        </span>
      </span>
    </div>
  )
}
