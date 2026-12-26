import type { RoomId } from '@ld/little-fixing-core'
import type { Place } from './places'
import type { Stop } from '@/game/ride'
import type { Shown } from '@/game/shown'
import { inASentence, isTideOut, village } from '@ld/little-fixing-core'
import { STOPS } from '@/game/ride'
import { dressOf } from '@/world/dress'
import { BEACH, MAP, MAP_SCALE, SPOTS } from './map-layout'
import { mapUrl } from './map-picture'
import { mendedWords, needsWords, placesFor } from './places'

/** Somewhere along the sand, or out past the end of it. */
const ON_THE_BEACH: readonly RoomId[] = ['tideline', 'sandbank']

/** "Telescope focus knob" is "focus knob" on the map, where there is only room for two words. */
const inShort = (part: string) => part.split(' ').slice(-2).join(' ').toLowerCase()

/**
 * The whole village: the picture, and over it a list of the nine places. Anywhere the tram goes, its other stops are
 * buttons, and tapping one rides there.
 */
export function VillageMap({ shown: { save, room }, onRide }: { shown: Shown, onRide: (to: Stop) => void }) {
  const places = placesFor(village, save, room)
  const lighthouse = places.find(({ id }) => id === 'lighthouse')!
  const isOnTheBeach = ON_THE_BEACH.includes(room)
  const hasBeach = isTideOut(save)
  const url = mapUrl({
    open: places.filter(({ isOpen }) => isOpen).map(({ id }) => id),
    // Down the line you are nowhere on this one.
    here: isOnTheBeach ? 'beach' : places.find(({ isHere }) => isHere)?.id ?? null,
    hasTram: save.fitted['tram-lever'] !== undefined,
    hasClock: save.fitted['station-clock-hand'] !== undefined,
    isLit: lighthouse.mended === lighthouse.parts,
    // Nothing on it is any different for being later in the month.
    dress: { ...dressOf('street', save), day: 1 },
    hasBeach,
  })
  const canRide = ({ id, isOpen, isHere }: Place) => isOpen && !isHere && save.fitted['tram-lever'] !== undefined && [id, room].every(stop => STOPS.includes(stop as Stop))
  const hasShut = places.some(({ needs }) => needs !== null && needs !== 'ticket')
  const needsTicket = places.some(({ needs }) => needs === 'ticket')
  return (
    <>
      <div className="lf-map" style={{ height: MAP.height * MAP_SCALE }}>
        <img src={url} alt="" width={MAP.width * MAP_SCALE} height={MAP.height * MAP_SCALE} className="lf-map-picture" />
        <ul aria-label="The village">
          {places.map(place => <MapName key={place.id} place={isOnTheBeach ? { ...place, isHere: false } : place} onRide={canRide(place) ? () => onRide(place.id as Stop) : null} />)}
          {hasBeach ? <BeachName isHere={isOnTheBeach} /> : null}
        </ul>
      </div>
      {places.some(canRide) ? <p className="pt-3 text-lg">Tap a tram stop to ride there.</p> : null}
      {hasShut ? <p className="pt-3 text-lg">Every closed place is closed because a part is missing. Print it, and that end of the village opens up.</p> : null}
      {needsTicket ? <p className="pt-3 text-lg">Past the high street, you need the ticket as well.</p> : null}
    </>
  )
}

function MapName({ place, onRide }: { place: Place, onRide: (() => void) | null }) {
  const { id, name, isHere, isOpen, needs } = place
  const { y, side } = SPOTS[id].name
  return (
    <li className="lf-map-name" data-side={side} data-shut={isOpen ? undefined : true} aria-current={isHere ? 'location' : undefined} style={{ top: y * MAP_SCALE }}>
      <span aria-hidden="true">
        {onRide ? <span className="lf-map-stop" /> : null}
        {name}
        <span className="lf-map-small">{needs === null ? mendedWords(place) : needs === 'ticket' ? 'the ticket' : inShort(needs.part)}</span>
      </span>
      <span className="sr-only">{[`${name}.`, isHere ? 'You are here.' : '', isOpen ? `${mendedWords(place)}.` : `Closed. ${needsWords(place)}`].filter(Boolean).join(' ')}</span>
      {onRide ? <button type="button" className="lf-map-ride" aria-label={`Take the tram to ${inASentence(name)}`} onClick={onRide} /> : null}
    </li>
  )
}

function BeachName({ isHere }: { isHere: boolean }) {
  return (
    <li className="lf-map-name" data-side={BEACH.name.side} aria-current={isHere ? 'location' : undefined} style={{ top: BEACH.name.y * MAP_SCALE }}>
      <span aria-hidden="true">The beach</span>
      <span className="sr-only">{isHere ? 'The beach. You are here.' : 'The beach. Below the high street, any day you like.'}</span>
    </li>
  )
}
