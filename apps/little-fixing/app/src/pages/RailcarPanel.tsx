import type { PageProps } from '@/components/page-props'
import type { OnTheLine } from '@/features/notebook/down-the-line'
import { RAILCAR_HOME } from '@ld/little-fixing-core'
import { Panel } from '@/components/Panel'
import { lineFor, timetable } from '@/features/notebook/down-the-line'

/** As many stops as there is room to say everything about, on a small phone. */
const ROOM_FOR = 2

/** Where to, and what anybody knows about it. The line runs down the page with you on it, the same as the tram’s. */
export function RailcarPanel({ shown: { save, room }, style, play }: PageProps<'railcar'>) {
  const stops = lineFor(save, room)
  const away = stops.filter(({ id, why }) => id !== RAILCAR_HOME && why === null)
  // With somewhere still to be mended, the ones with nothing left to do say only that, so that it shows without scrolling. So do
  // the ones you know already, once there are too many to read about all of them. What the trouble is there is on the map.
  const isTight = away.length > ROOM_FOR
  const isShort = ({ isFinished, hasBeen, waiting }: OnTheLine) =>
    away.some(one => !one.isFinished) && (isFinished || (isTight && hasBeen && waiting === null))
  return (
    <Panel
      title="The railcar"
      style={style}
      onClose={play.closePage}
      footer={<button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Stay here</button>}
    >
      <p>{timetable(save)}</p>
      <ul aria-label="Stops">
        {stops.map(stop => <StopRow key={stop.id} stop={stop} isTight={isTight} isShort={isShort(stop)} onRide={() => play.catchRailcar(stop.id)} />)}
      </ul>
    </Panel>
  )
}

function StopRow({ stop, isTight, isShort, onRide }: { stop: OnTheLine, isTight: boolean, isShort: boolean, onRide: () => void }) {
  const { name, isHere, known, waiting, mended, why } = stop
  if (isHere || why !== null) {
    return (
      <li className="lf-stop" data-tight={isTight || undefined} data-here={isHere || undefined} data-shut={isHere ? undefined : true}>
        <span className="text-lg">{name}</span>
        <span className="text-sm text-base-content/80">{isHere ? ['You’re here', waiting].filter(Boolean).join('. ') : why}</span>
      </li>
    )
  }
  return (
    <li className="lf-stop" data-tight={isTight || undefined}>
      <button type="button" className={`btn h-auto w-full px-3 py-1.5 text-left ${isShort ? 'flex-wrap justify-between gap-y-0' : 'flex-col items-start gap-0'}`} onClick={onRide}>
        <span>{name}</span>
        {isShort ? null : <span className="text-sm text-base-content/80">{waiting ?? known}</span>}
        {mended ? <span className="text-sm text-base-content/80">{mended}</span> : null}
      </button>
    </li>
  )
}
