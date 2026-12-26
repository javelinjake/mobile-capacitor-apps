import type { OnTheLine } from './down-the-line'
import type { Halt } from '@/game/ride'
import type { Shown } from '@/game/shown'
import { RAILCAR_HOME } from '@ld/little-fixing-core'
import { isAtAStop, lineFor } from './down-the-line'
import { STRIP, stripUrl } from './line-picture'
import { MAP_SCALE } from './map-layout'

/**
 * What is past the station: a strip of the line for every village, and what is known about each. Standing where the
 * railcar stops, the villages are buttons, the same as the tram’s stops are.
 */
export function DownTheLine({ shown: { save, room }, onRide }: { shown: Shown, onRide: (to: Halt) => void }) {
  const [home, ...others] = lineFor(save, room)
  if (!home)
    return null
  const canCatch = isAtAStop(room)
  return (
    <>
      <h2 className="pt-5 pb-1 text-lg">Down the line</h2>
      <ul aria-label="Down the line">
        {others.map(one => <Village key={one.id} one={one} onRide={canCatch && !one.isHere && one.why === null ? () => onRide(one.id) : null} />)}
      </ul>
      {canCatch && !home.isHere ? <button type="button" className="btn btn-outline mt-3 w-full" onClick={() => onRide(RAILCAR_HOME)}>Take the railcar home</button> : null}
    </>
  )
}

function Village({ one, onRide }: { one: OnTheLine, onRide: (() => void) | null }) {
  const { id, name, isHere, hasBeen, known, waiting, mended } = one
  const url = stripUrl({ id: id as Exclude<Halt, 'station'>, hasBeen, isHere })
  return (
    <li className="pb-3" aria-current={isHere ? 'location' : undefined}>
      <div className="lf-map" style={{ height: STRIP.height * MAP_SCALE }}>
        <img src={url} alt="" width={STRIP.width * MAP_SCALE} height={STRIP.height * MAP_SCALE} className="lf-map-picture" />
        <span className="lf-map-name lf-map-strip" data-side="left" data-shut={hasBeen ? undefined : true}>
          <span aria-hidden="true">
            {onRide ? <span className="lf-map-stop" /> : null}
            {name}
            <span className="lf-map-small">{mended ?? 'not been yet'}</span>
          </span>
          <span className="sr-only">{[`${name}.`, isHere ? 'You are here.' : '', mended ? `${mended}.` : 'You haven’t been yet.'].filter(Boolean).join(' ')}</span>
          {onRide ? <button type="button" className="lf-map-ride" aria-label={`Take the railcar to ${name}`} onClick={onRide} /> : null}
        </span>
      </div>
      <p className="pt-2 text-lg">{waiting ?? known}</p>
    </li>
  )
}
