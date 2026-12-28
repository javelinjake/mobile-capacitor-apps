import type { Pitch } from '../rules/stall'
import type { Save, Village, Who } from '../rules/types'
import type { RoomId, Standing, Stay } from './types'
import { AWAY_JOBS } from '../rules/away'
import { bigDayFor } from '../rules/big-day-prints'
import { isEverybodyAtTheGate } from '../rules/book'
import { helpers } from '../rules/helpers'
import { find } from '../rules/items'
import { asksToday, canGo, isForJob } from '../rules/jobs'
import { BOAT_IN, hasMetMerrin, isMerrinHere } from '../rules/other-light'
import { isPartyOn } from '../rules/party'
import { isStepTableOut, pitchToday } from '../rules/stall'
import { hasBeenTo, isVillageOpen, villageOfPerson } from '../rules/villages'
import { partWords } from '../story/parts'
import { scenes } from '../story/scenes'
import { isNightOfTheLight, isRedBoatOut, wrenIsAsleep } from '../story/when'
import { placeAtTheBigDay } from './big-days'
import { atYourGate } from './gate'
import { partyPlaces } from './party'
import { rooms } from './rooms'
import { isIn } from './things'
import { villageDays } from './villages'

/** Where everybody is, by the time of day and by what you have mended. */

const at = (hour: number) => hour * 60
const isInYourHands = (part: string) => (save: Save) => save.carrying.some(isForJob(part))
const all = (...tests: ((save: Save) => boolean)[]) => (save: Save) => tests.every(test => test(save))
const ownsShop = (save: Save) => save.place !== 'box-room' && save.place !== 'garage'
/** Where your printers are, once they have left home. The shop is still yours after that, and has none in it. */
const workshop = (save: Save): RoomId => save.place.startsWith('works') ? 'works' : 'shop'
/** From when it opens until it shuts, and then they go home. Not on the night of the light, when Bex comes home on the last tram with you. */
function isMindingTheStall(area: Pitch['area']) {
  return (save: Save): boolean => {
    const pitch = pitchToday(save)
    return pitch?.area === area && save.minute >= pitch.opens && save.minute < pitch.closes && !isNightOfTheLight(save)
  }
}
const isMindingTheStep = all(isMindingTheStall('street'), isStepTableOut)
/** The stall is Bex’s from when it opens, so she is a little late putting out the lamps for the Longest Night, and first away from the Fete. While a big day is on, she is at that. On the step it is the same for Pat. */
function isTiedToTheStall(save: Save, who: Who): boolean {
  const today = bigDayFor(save, save.day)?.big
  const isTheirs = who === 'Bex' ? isMindingTheStall('pier')(save) : who === 'Pat' && isMindingTheStep(save)
  return isTheirs && !(today && save.minute >= today.opens && save.minute < today.closes)
}
const helps = (who: Who) => (save: Save, village: Village) => helpers(village, save).includes(who)
const isDown = isIn('walking-stick-foot')

/**
 * The last one whose time has come and which counts is where they are. Everybody can be found from the moment you get up
 * until you go to bed: somebody who needs you is no use if they have gone home. The only one who cannot is in `isAway`.
 */
const days: Record<Who, Stay[]> = {
  'Bex': [
    { from: 0, room: 'bedroom', spot: 'bex' },
    { from: 0, room: 'kitchen', spot: 'kettle', when: isIn('gate-handle') },
    { from: at(13), room: 'garden', spot: 'beans', when: isIn('gate-handle') },
    { from: at(18), room: 'kitchen', spot: 'kettle', when: isIn('gate-handle') },
    { from: at(9), room: 'shop', spot: 'till', when: ownsShop },
    { from: at(18), room: 'kitchen', spot: 'kettle', when: ownsShop },
    { from: 0, room: 'pier', spot: 'stall-bex', when: isMindingTheStall('pier') },
  ],
  'Len': [
    { from: 0, room: 'cottage', spot: 'armchair' },
    { from: at(10), room: 'street', spot: 'bench' },
    { from: at(17), room: 'cottage', spot: 'armchair' },
    { from: 0, room: 'street', spot: 'tram', when: isIn('tram-lever') },
  ],
  'Pat': [
    { from: 0, room: 'post-office', spot: 'counter', paces: ['counter', 'counter', 'at-the-pile', 'counter', 'counter', 'at-the-pigeonholes'] },
    { from: at(17.5), room: 'allotments', spot: 'greenhouse', when: isIn('vent-clips') },
    { from: 0, room: 'street', spot: 'stall-pat', when: isMindingTheStep },
  ],
  'Wren': [
    { from: 0, room: 'flats', spot: 'wren' },
    { from: at(9), room: 'street', spot: 'sign' },
    { from: at(14), room: 'allotments', spot: 'scarecrow', when: all(isIn('missing-f'), isIn('vent-clips')) },
    { from: at(18), room: 'flats', spot: 'wren' },
    { from: at(16), room: 'dome', spot: 'map', when: isIn('star-map-pins') },
  ],
  'Marta': [
    { from: 0, room: 'flats', spot: 'marta' },
    { from: at(11), room: 'street', spot: 'marta', when: isIn('digger-wheel') },
    { from: at(16), room: 'flats', spot: 'marta' },
    { from: at(9), room: 'shop', spot: 'packing', when: (save, village) => ownsShop(save) && helps('Marta')(save, village) },
    { from: at(17), room: 'flats', spot: 'marta', when: helps('Marta') },
  ],
  'Dev': [
    { from: 0, room: 'flats', spot: 'dev' },
    { from: at(15), room: 'cafe', spot: 'window', when: isIn('washing-machine-foot') },
    { from: at(19), room: 'flats', spot: 'dev' },
    { from: at(20), room: 'shop', spot: 'night', when: (save, village) => ownsShop(save) && helps('Dev')(save, village) },
    // He goes where the printers go. Sunita has shut the canteen by then, and the kettle is still warm.
    { from: at(20), room: 'works', spot: 'canteen', when: (save, village) => workshop(save) === 'works' && helps('Dev')(save, village) },
  ],
  'Mrs Lall': [
    { from: 0, room: 'flats', spot: 'lall' },
    { from: at(12), room: 'cafe', spot: 'table', when: isIn('music-box-key') },
    { from: at(15), room: 'flats', spot: 'lall' },
  ],
  'Sunita': [
    { from: 0, room: 'cafe', spot: 'counter' },
    { from: at(10), room: 'works', spot: 'canteen', when: isIn('canteen-urn-tap') },
    { from: at(15), room: 'cafe', spot: 'counter' },
  ],
  'Noor': [
    { from: 0, room: 'harbour', spot: 'office' },
    { from: at(12), room: 'harbour', spot: 'quay' },
    { from: at(18), room: 'harbour', spot: 'lanterns' },
  ],
  'Mags': [
    { from: 0, room: 'harbour', spot: 'boat' },
    { from: at(14), room: 'harbour', spot: 'nets' },
    { from: at(19), room: 'harbour', spot: 'boat' },
  ],
  'Dov': [{ from: 0, room: 'chandlery', spot: 'counter' }],
  'Kit': [
    { from: 0, room: 'harbour', spot: 'chips' },
    { from: at(12), room: 'pier', spot: 'candyfloss', when: isIn('big-wheel-gear') },
    { from: at(19), room: 'harbour', spot: 'chips' },
  ],
  'Fitz': [
    { from: 0, room: 'allotments', spot: 'marrow' },
    { from: at(17), room: 'allotments', spot: 'shed' },
  ],
  'Joyce': [
    { from: 0, room: 'allotments', spot: 'hives' },
    { from: at(14), room: 'station', spot: 'buffet', when: isIn('station-clock-hand') },
    { from: at(18), room: 'allotments', spot: 'hives' },
    // "Oh, somebody is": she was three pots in before you came with the end caps.
    { from: 0, room: 'station', spot: 'buffet', when: isInYourHands('bench-end-caps') },
  ],
  'Arthur': [
    { from: 0, room: 'station', spot: 'platform' },
    { from: at(13), room: 'station', spot: 'tickets' },
  ],
  'Tomasz': [
    { from: 0, room: 'station', spot: 'train' },
    { from: at(9), room: 'works', spot: 'belt', when: isIn('works-door-crank') },
    { from: at(18), room: 'station', spot: 'train' },
  ],
  'Ines': [
    { from: 0, room: 'station', spot: 'suitcase' },
    { from: at(10), room: 'cafe', spot: 'writing', when: isIn('suitcase-wheel') },
    { from: at(15), room: 'harbour', spot: 'wall', when: isIn('suitcase-wheel') },
    { from: at(20), room: 'cafe', spot: 'writing', when: isIn('suitcase-wheel') },
  ],
  'Olwen': [
    { from: 0, room: 'harbour', spot: 'pier-gate' },
    { from: 0, room: 'pier', spot: 'wheel', when: isIn('big-wheel-gear') },
    { from: at(16), room: 'pier', spot: 'organ', when: isIn('big-wheel-gear') },
  ],
  'Mr Cole': [{ from: 0, room: 'arcade', spot: 'change' }],
  'Ida': [
    { from: 0, room: 'dome', spot: 'telescope' },
    { from: at(18), room: 'observatory', spot: 'bench' },
    { from: 0, room: 'post-office', spot: 'kettle', when: isDown },
    { from: at(12), room: 'works', spot: 'gear', when: isDown },
    { from: at(18), room: 'kitchen', spot: 'table', when: isDown },
  ],
  'Merrin': [{ from: 0, room: 'harbour', spot: 'jetty' }],
  ...villageDays,
}

/** Not in the village yet. */
const arrives: Partial<Record<Who, (save: Save) => boolean>> = {
  Ines: isIn('ticket-machine-gear'),
  // Up on the hill all along, but nobody has seen Ida since the storm. Only the note says so.
  Ida: isIn('telescope-focus-knob'),
  Merrin: save => save.seen.includes(BOAT_IN) || hasMetMerrin(save),
}

/** Home on the last tram with everybody, and straight to bed. Len, Bex and Ida get off where you do. */
const isInBed = (save: Save) => isNightOfTheLight(save) && save.seen.includes('last-tram')

/** You could have been to where they are to be found, so they know who you are. */
function couldHaveMet(save: Save, who: Who): boolean {
  if (who === 'Merrin')
    return hasMetMerrin(save)
  const theirs = villageOfPerson(who)
  return theirs ? hasBeenTo(save, theirs.id) : canGo(save, rooms[days[who][0]!.room].area)
}

/** In the village, and nowhere you could find them. Whatever they are called to brings them back. */
const isAway: Partial<Record<Who, (save: Save, village: Village) => boolean>> = {
  // Asleep, as Marta says. And from when Ida lets her loose on the star map until you have met Ida yourself: she would
  // only tell you.
  Wren: (save, village) => wrenIsAsleep(save) || isInBed(save) || (!save.seen.includes('meeting-ida') && asksToday(village, save).some(({ id }) => id === 'star-map-pins')),
  Pat: isInBed,
  Olwen: isInBed,
  Noor: isInBed,
  Arthur: isInBed,
  Mags: isRedBoatOut,
  Merrin: save => !isMerrinHere(save),
}

export interface Whereabouts extends Standing {
  room: RoomId
}

const PEOPLE = Object.keys(days) as Who[]

const pacing = ({ spot, paces }: Stay, minute: number) => paces ? paces[Math.floor(minute / 10) % paces.length]! : spot

/**
 * Where somebody is, or null when nobody could find them. Whoever asked for the part you are carrying goes on ahead to
 * watch it go in. Asked only as you walk into a place and as the hours pass, so nobody vanishes in front of you.
 *
 * Somebody can be wanted in two places at once: at home for a scene, and at the station for the part in your hands. Then
 * they are in whichever of them you are in. `here` is that room, and without it you get the one that matters most.
 */
export function whereIs(village: Village, save: Save, who: Who, here?: RoomId): Whereabouts | null {
  if (arrives[who] && !arrives[who](save))
    return null
  const theirs = villageOfPerson(who)
  if (theirs && !isVillageOpen(save, theirs.id))
    return null
  const calls = [...waitsForTheLight(village, save, who), ...onStage(village, save, who), ...cameToWatch(village, save, who)]
  // Everybody you know is round at yours, and nobody you do not.
  const party = who !== 'Bex' && isPartyOn(save) && couldHaveMet(save, who) ? partyPlaces[who] : undefined
  // Nobody is left out: by then there is not one of them you have not met.
  const gate = isEverybodyAtTheGate(save) ? atYourGate(who) : undefined
  const called = calls.find(({ room }) => room === here) ?? party ?? gate ?? calls[0]
  if (called)
    return called
  if (isAway[who]?.(save, village))
    return null
  const stay = days[who].findLast(({ from, when }) => save.minute >= from && (!when || when(save, village)))!
  // Only somebody you could have met: nobody comes down off the pier before there is a way up on to it.
  const isWorking = isTiedToTheStall(save, who)
  const outing = !isWorking && canGo(save, rooms[stay.room].area) ? placeAtTheBigDay(save, who, room => canGo(save, rooms[room].area)) : null
  if (outing?.isHost)
    return outing
  return besideIt(village, save, who) ?? outing ?? { room: stay.room, ...rooms[stay.room].spots[pacing(stay, save.minute)]! }
}

/** The spot for one of the people called to something, by their place in the list. Nothing for somebody who is not in it. */
function calledTo(room: RoomId, name: string, place: number): Whereabouts[] {
  const spot = rooms[room].spots[place === 0 ? name : `${name}-${place + 1}`]
  return spot ? [{ room, ...spot }] : []
}

/** A scene that is due has its people waiting where it happens. The night of the light, the only one is on the last tram. */
function onStage(village: Village, save: Save, who: Who): Whereabouts[] {
  return scenes.flatMap(({ id, cast, rooms: where, when }) => {
    const place = cast?.indexOf(who) ?? -1
    if (place < 0 || !where || save.seen.includes(id) || (isNightOfTheLight(save) && id !== 'last-tram') || !when(village, save))
      return []
    // One that can happen in two places happens by your printers.
    const room = where.length > 1 ? workshop(save) : where[0]!
    return calledTo(room, `scene-${id}`, place)
  })
}

/** They are up there already when the last piece of the lens gear comes, so nobody misses it. */
function waitsForTheLight(village: Village, save: Save, who: Who): Whereabouts[] {
  const inHand = save.carrying.filter(({ part }) => part === 'lens-gear').length
  const isLast = inHand > 0 && (save.fitted['lens-gear']?.pieces ?? 0) + inHand === find(village, 'lens-gear').pieces!
  return isLast ? calledTo('lens-room', 'scene-the-light', ['Len', 'Bex'].indexOf(who)) : []
}

/** Which room each broken thing is in. What comes in a letter stays on the mat, with its envelope. */
export const ROOM_OF: Record<string, RoomId> = Object.fromEntries(Object.values(rooms).flatMap(room =>
  room.things.flatMap(({ use }) => use.kind === 'part' ? [[use.part, room.id]] : use.kind === 'mat' ? AWAY_JOBS.map(id => [id, room.id]) : [])))

function cameToWatch(village: Village, save: Save, who: Who): Whereabouts[] {
  return save.carrying.filter(({ part }) => save.asked.includes(part)).flatMap(({ part: id }) =>
    calledTo(ROOM_OF[id]!, `by-${id}`, [find(village, id).who, ...partWords[id]!.watching ?? []].indexOf(who)))
}

/** They ask for these standing next to them: "a stall here", "that’s her urn". And there they stay until it is mended. */
const ASKED_ON_THE_SPOT = ['stall-pegs', 'candyfloss-guard', 'pattern-drawer-pulls', 'skylight-catch', 'canteen-urn-tap', 'belt-roller']

function besideIt(village: Village, save: Save, who: Who): Whereabouts | null {
  // Asked every village minute of everybody, so the quick question comes first.
  if (!ASKED_ON_THE_SPOT.some(id => !save.fitted[id] && find(village, id).who === who))
    return null
  // The very next thing they would ask for, or one that is in your notebook: not one that has to wait for another of theirs.
  const next = asksToday(village, save).find(part => part.who === who)?.id
  const wants = [next, ...save.asked].find(id => id && ASKED_ON_THE_SPOT.includes(id) && !save.fitted[id] && find(village, id).who === who)
  return wants ? calledTo(ROOM_OF[wants]!, `by-${wants}`, 0)[0] ?? null : null
}

/** Everybody in a room. */
export function whoIsIn(village: Village, save: Save, room: RoomId): (Standing & { who: Who })[] {
  return PEOPLE.flatMap((who) => {
    const place = whereIs(village, save, who, room)
    return place?.room === room ? [{ who, at: place.at, facing: place.facing }] : []
  })
}
