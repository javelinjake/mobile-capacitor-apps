import type { PageProps } from '@/components/page-props'
import type { OnTheLine } from '@/features/notebook/down-the-line'
import { clockWords, railcar, rideTakes, told } from '@ld/little-fixing-core'
import { Panel } from '@/components/Panel'
import { lineFor } from '@/features/notebook/down-the-line'

/** Where to, and what anybody knows about it. The line runs down the page with you on it, the same as the tram’s. */
export function RailcarPanel({ shown: { save, room }, style, play }: PageProps<'railcar'>) {
  const stops = lineFor(save, room)
  return (
    <Panel
      title="The railcar"
      style={style}
      onClose={play.closePage}
      footer={<button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Stay here</button>}
    >
      <p>{`${told.capital(told.howLong(rideTakes(save)))} each way. Out from ${clockWords(railcar.from)} until ${clockWords(railcar.until)}, and home whenever you like.`}</p>
      <ul className="lf-line" aria-label="Stops">
        {stops.map(stop => <StopRow key={stop.id} stop={stop} onRide={() => play.catchRailcar(stop.id)} />)}
      </ul>
    </Panel>
  )
}

function StopRow({ stop, onRide }: { stop: OnTheLine, onRide: () => void }) {
  const { name, isHere, known, mended, why } = stop
  if (isHere || why !== null) {
    return (
      <li className="lf-stop" data-here={isHere || undefined} data-shut={isHere ? undefined : true}>
        <span className="text-lg">{name}</span>
        <span className="text-sm text-base-content/80">{isHere ? 'You’re here' : why}</span>
      </li>
    )
  }
  return (
    <li className="lf-stop">
      <button type="button" className="btn h-auto w-full flex-col items-start gap-0 px-3 py-1.5 text-left" onClick={onRide}>
        <span>{name}</span>
        <span className="text-sm text-base-content/80">{known}</span>
        {mended ? <span className="text-sm text-base-content/80">{mended}</span> : null}
      </button>
    </li>
  )
}
