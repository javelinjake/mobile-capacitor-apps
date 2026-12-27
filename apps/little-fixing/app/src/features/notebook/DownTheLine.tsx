import type { MapSet } from '@ld/little-fixing-core'
import type { OnTheLine } from './down-the-line'
import type { Halt } from '@/game/ride'
import type { Shown } from '@/game/shown'
import type { Dress } from '@/world/art/kit/months'
import { RAILCAR_HOME } from '@ld/little-fixing-core'
import { isAtAStop, lineFor } from './down-the-line'
import { STRIP, stripUrl } from './line-picture'
import { MAP_SCALE } from './map-layout'
import { mapDress } from './map-picture'

type VillageHalt = Exclude<Halt, 'station'>

interface DownTheLineProps {
  shown: Shown
  onLook: (set: MapSet) => void
  onRide: (to: Halt) => void
}

/**
 * What is past the station: a strip of the line for every village, and what is known about each. They are places like the
 * nine above them, so each is a button to its own page. A dot is where the railcar could take you from here, and the page
 * has a way to ride.
 */
export function DownTheLine({ shown: { save, room }, onLook, onRide }: DownTheLineProps) {
  const [home, ...others] = lineFor(save, room)
  if (!home)
    return null
  const canCatch = isAtAStop(room)
  return (
    <>
      <h2 className="pt-5 pb-1 text-lg">Down the line</h2>
      <ul aria-label="Down the line">
        {others.map(one => <Village key={one.id} one={one} dress={mapDress(save)} canRide={canCatch && !one.isHere && one.why === null} onLook={() => onLook(one.id as VillageHalt)} />)}
      </ul>
      {canCatch && !home.isHere ? <button type="button" className="btn btn-outline mt-3 w-full" onClick={() => onRide(RAILCAR_HOME)}>Take the railcar home</button> : null}
    </>
  )
}

function Village({ one, dress, canRide, onLook }: { one: OnTheLine, dress: Dress, canRide: boolean, onLook: () => void }) {
  const { id, name, isHere, hasBeen, known, waiting, mended } = one
  const url = stripUrl({ id: id as VillageHalt, hasBeen, isHere, dress })
  return (
    <li className="pb-3" aria-current={isHere ? 'location' : undefined}>
      <div className="lf-map" style={{ height: STRIP.height * MAP_SCALE }}>
        <img src={url} alt="" width={STRIP.width * MAP_SCALE} height={STRIP.height * MAP_SCALE} className="lf-map-picture" />
        <span className="lf-map-name lf-map-strip" data-side="left" data-shut={hasBeen ? undefined : true}>
          <span aria-hidden="true">
            {canRide ? <span className="lf-map-stop" /> : null}
            {name}
            <span className="lf-map-small">{mended ?? 'not been yet'}</span>
          </span>
          <span className="sr-only">{[`${name}.`, isHere ? 'You are here.' : '', mended ? `${mended}.` : 'You haven’t been yet.'].filter(Boolean).join(' ')}</span>
          <button type="button" className="lf-map-ride" aria-label={`${name}: what’s left to do`} onClick={onLook} />
        </span>
      </div>
      <p className="pt-2 text-lg">{waiting ?? known}</p>
    </li>
  )
}
