import type { PageProps } from '@/components/page-props'
import type { Place } from '@/features/notebook/places'
import type { Stop } from '@/game/ride'
import { isLastTramWaiting, village } from '@ld/little-fixing-core'
import { Panel } from '@/components/Panel'
import { mendedWords, needsWords, placesFor } from '@/features/notebook/places'
import { RIDE_SECONDS, STOPS } from '@/game/ride'
import { CLOCK_SPEED } from '@/game/session'

/** Which stop to ride to. The line runs down the page, with you on it. */
export function TramPanel({ shown: { save, room }, style, play }: PageProps<'tram'>) {
  const places = placesFor(village, save, room)
  // The night the light comes back. It is the only tram there is a last one of.
  const isLast = isLastTramWaiting(village, save)
  return (
    <Panel
      title={isLast ? 'The last tram' : 'The tram'}
      style={style}
      onClose={play.closePage}
      footer={<button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Stay here</button>}
    >
      {/* The clock stops whenever somebody on board is talking, so it is never more than this. */}
      <p>{isLast ? 'They’re holding it for you. It won’t go without you.' : `${RIDE_SECONDS} seconds to any stop. By the village clock, ${RIDE_SECONDS * CLOCK_SPEED} minutes at most.`}</p>
      <ul className="lf-line" aria-label="Stops">
        {STOPS.map(stop => <StopRow key={stop} place={places.find(({ id }) => id === stop)!} onRide={() => play.catchTram(stop as Stop)} />)}
      </ul>
    </Panel>
  )
}

function StopRow({ place, onRide }: { place: Place, onRide: () => void }) {
  const { name, isHere, isOpen } = place
  if (isHere || !isOpen) {
    return (
      <li className="lf-stop" data-here={isHere || undefined} data-shut={isOpen ? undefined : true}>
        <span className="text-lg">{name}</span>
        <span className="text-sm text-base-content/80">{isHere ? 'You’re here' : needsWords(place)}</span>
      </li>
    )
  }
  return (
    <li className="lf-stop">
      <button type="button" className="btn w-full flex-col items-start gap-0 px-3 py-1.5 text-left" onClick={onRide}>
        <span>{name}</span>
        <span className="text-sm text-base-content/80">{mendedWords(place)}</span>
      </button>
    </li>
  )
}
