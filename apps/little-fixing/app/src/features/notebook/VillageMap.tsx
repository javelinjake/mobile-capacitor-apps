import type { SetName } from '@ld/little-fixing-core'
import type { Place } from './places'
import type { Shown } from '@/game/shown'
import { inASentence, setOf, village } from '@ld/little-fixing-core'
import { MAP, MAP_SCALE, SPOTS } from './map-layout'
import { mapUrl } from './map-picture'
import { mendedWords, needsWords, placesFor, tramGoesTo } from './places'

/** "Telescope focus knob" is "focus knob" on the map, where there is only room for two words. */
const inShort = (part: string) => part.split(' ').slice(-2).join(' ').toLowerCase()

/**
 * The whole village: the picture, and over it a list of the nine places. Every one is a button to its own page, with what
 * is left to do there. The ones with a dot are where the tram could take you from here, and their page has a way to ride.
 */
export function VillageMap({ shown: { save, room }, onLook }: { shown: Shown, onLook: (set: SetName) => void }) {
  const places = placesFor(village, save, room)
  const lighthouse = places.find(({ id }) => id === 'lighthouse')!
  const url = mapUrl({
    open: places.filter(({ isOpen }) => isOpen).map(({ id }) => id),
    // Down the line you are nowhere on this one.
    here: places.find(({ isHere }) => isHere)?.id ?? null,
    hasTram: save.fitted['tram-lever'] !== undefined,
    hasClock: save.fitted['station-clock-hand'] !== undefined,
    isLit: lighthouse.mended === lighthouse.parts,
  })
  const canRide = (place: Place) => tramGoesTo(save, room, place)
  const hasShut = places.some(({ needs }) => needs !== null && needs !== 'ticket')
  const needsTicket = places.some(({ needs }) => needs === 'ticket')
  return (
    <>
      <div className="lf-map" style={{ height: MAP.height * MAP_SCALE }}>
        <img src={url} alt="" width={MAP.width * MAP_SCALE} height={MAP.height * MAP_SCALE} className="lf-map-picture" />
        <ul aria-label="The village">{places.map(place => <MapName key={place.id} place={place} hasTram={canRide(place)} onLook={() => onLook(setOf(place.id)!)} />)}</ul>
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
      <button type="button" className="lf-map-ride" aria-label={`What’s left to do at ${inASentence(name)}`} onClick={onLook} />
    </li>
  )
}
