import type { MapSet, RoomId } from '@ld/little-fixing-core'
import type { Place } from './places'
import type { Shown } from '@/game/shown'
import { hasBeenToTheBeach, isDone, isSandbankOpen, isTideOut, setOf, village } from '@ld/little-fixing-core'
import { dressOf } from '@/world/dress'
import { BEACH, MAP, MAP_SCALE, SPOTS } from './map-layout'
import { mapUrl } from './map-picture'
import { mendedWords, needsWords, placesFor, tramGoesTo } from './places'

/** Somewhere along the sand, or out past the end of it. */
const ON_THE_BEACH: readonly RoomId[] = ['tideline', 'sandbank']

/** "Telescope focus knob" is "focus knob" on the map, where there is only room for two words. */
const inShort = (part: string) => part.split(' ').slice(-2).join(' ').toLowerCase()

/**
 * The whole village: the picture, and over it a list of the nine places. Every one is a button to its own page, with what
 * is left to do there. The ones with a dot are where the tram could take you from here, and their page has a way to ride.
 * The beach is not one of the nine, and nothing on it wants mending: it opens what you have found there, once you have been.
 */
export function VillageMap({ shown: { save, room }, onLook, onFinds }: { shown: Shown, onLook: (set: MapSet) => void, onFinds: () => void }) {
  const places = placesFor(village, save, room)
  const isOnTheBeach = ON_THE_BEACH.includes(room)
  const hasBeach = isTideOut(save)
  const url = mapUrl({
    open: places.filter(({ isOpen }) => isOpen).map(({ id }) => id),
    // Down the line you are nowhere on this one.
    here: isOnTheBeach ? 'beach' : places.find(({ isHere }) => isHere)?.id ?? null,
    hasTram: save.fitted['tram-lever'] !== undefined,
    hasClock: save.fitted['station-clock-hand'] !== undefined,
    isLit: isDone(village, save, 'lens-gear'),
    // Nothing on it is any different for being later in the month.
    dress: { ...dressOf('street', save), day: 1 },
    hasBeach,
  })
  const canRide = (place: Place) => tramGoesTo(save, room, place)
  const hasShut = places.some(({ needs }) => needs !== null && needs !== 'ticket')
  const needsTicket = places.some(({ needs }) => needs === 'ticket')
  return (
    <>
      <div className="lf-map" style={{ height: MAP.height * MAP_SCALE }}>
        <img src={url} alt="" width={MAP.width * MAP_SCALE} height={MAP.height * MAP_SCALE} className="lf-map-picture" />
        <ul aria-label="The village">
          {places.map(place => <MapName key={place.id} place={isOnTheBeach ? { ...place, isHere: false } : place} hasTram={canRide(place)} onLook={() => onLook(setOf(place.id))} />)}
          {hasBeach ? <BeachName isHere={isOnTheBeach} hasSandbank={isSandbankOpen(save)} onFinds={hasBeenToTheBeach(save) ? onFinds : null} /> : null}
        </ul>
      </div>
      <p className="pt-3 text-lg">{places.some(canRide) ? 'Tap a place to see what’s left to do there, or to ride there.' : 'Tap a place to see what’s left to do there.'}</p>
      {hasShut ? <p className="pt-3 text-lg">Every closed place is closed because a part is missing. Print it, and that end of the village opens up.</p> : null}
      {needsTicket ? <p className="pt-3 text-lg">Past the high street, you need the ticket as well.</p> : null}
    </>
  )
}

function MapName({ place, hasTram, onLook }: { place: Place, hasTram: boolean, onLook: () => void }) {
  const { id, name, isHere, isOpen, needs } = place
  const { y, side } = SPOTS[id].name
  return (
    <li className="lf-map-name" data-side={side} data-shut={isOpen ? undefined : true} aria-current={isHere ? 'location' : undefined} style={{ top: y * MAP_SCALE }}>
      <span aria-hidden="true">
        {hasTram ? <span className="lf-map-stop" /> : null}
        {name}
        <span className="lf-map-small">{needs === null ? mendedWords(place) : needs === 'ticket' ? 'the ticket' : inShort(needs.part)}</span>
      </span>
      <span className="sr-only">{[`${name}.`, isHere ? 'You are here.' : '', isOpen ? `${mendedWords(place)}.` : `Closed. ${needsWords(place)}`].filter(Boolean).join(' ')}</span>
      <button type="button" className="lf-map-ride" aria-label={`${name}: what’s left to do`} onClick={onLook} />
    </li>
  )
}

function BeachName({ isHere, hasSandbank, onFinds }: { isHere: boolean, hasSandbank: boolean, onFinds: (() => void) | null }) {
  return (
    <li className="lf-map-name" data-side={BEACH.name.side} aria-current={isHere ? 'location' : undefined} style={{ top: BEACH.name.y * MAP_SCALE }}>
      <span aria-hidden="true">
        The beach
        {hasSandbank ? <span className="lf-map-small">and the sandbank</span> : null}
      </span>
      <span className="sr-only">{['The beach.', isHere ? 'You are here.' : 'Below the high street, any day you like.', hasSandbank ? 'Mags’s dinghy goes out to the sandbank from the far end.' : ''].filter(Boolean).join(' ')}</span>
      {onFinds ? <button type="button" className="lf-map-ride" aria-label="The beach: what you’ve found" onClick={onFinds} /> : null}
    </li>
  )
}
