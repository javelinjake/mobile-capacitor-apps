import type { Month, RoomId, Save } from '@ld/little-fixing-core'
import type { Dress } from './art/kit/months'
import type { MonthThing } from './months/things'
import type { Sprite } from './places/types'
import { apart, firstOfTheMonth, monthOf, rooms, weatherOn } from '@ld/little-fixing-core'
import { asItIs, wearing } from './art/kit/months'
import { settled } from './art/kit/snow'
import { villageKept, villageSheltered } from './months/villages'

/** What today does to the room you are in, and which of the things in it take no notice. */

const HIGH: readonly RoomId[] = ['observatory', 'top-station']

export function dressOf(id: RoomId, save: Pick<Save, 'seed' | 'day'>): Dress {
  return {
    month: monthOf(save.day),
    weather: weatherOn(save),
    day: save.day - firstOfTheMonth(save.day) + 1,
    where: HIGH.includes(id) ? 'high' : rooms[id].outside ? 'outdoors' : 'indoors',
  }
}

/** Something in these gets bigger or smaller every day: the bonfire, and the snowman. */
const DAY_BY_DAY: readonly Month[] = ['November', 'January']

/** Whether what is painted for one will do for the other. */
export function isSameDress(one: Dress, other: Dress) {
  return one.month === other.month && one.weather === other.weather && one.where === other.where && (one.day === other.day || !DAY_BY_DAY.includes(one.month))
}

/** What is left out on a Wednesday, by the doors of that place. */
const leftOut = (room: string) => apart.DOORS.filter(door => door.room === room).map(({ id }) => id)

/** Green, and not growing outdoors: paint, a sock, a tomato under glass, the van’s green tape, the railcar, a book, a bottle, a paper lantern, whatever is in Pat’s window or left out on kerb day, and the marrow, who has a cushion. */
export const KEPT: Partial<Record<RoomId, readonly string[]>> = {
  allotments: ['marrow', 'hose', 'joint', 'standpipe', 'free-box', 'flask', 'bicycle', 'rosette', 'quest-judging-table'],
  harbour: ['quest-mags-bottle'],
  pier: ['stall-sign'],
  station: ['railcar', 'levers', 'booth', 'model-railway', 'tea-bar', 'tea-table', 'signal-box', 'lost-property', 'suitcase', 'trolley'],
  street: ['greenhouse', 'tomatoes', 'shop', 'quest-box-of-books', 'quest-swap-shelf', 'quest-swap-shelf-lane', 'quest-message-bottle', 'quest-ticket-punch', 'good-window', apart.SKIP.id, ...leftOut('street')],
  garden: ['on-the-step', 'mending', 'parcel', 'garden-lanterns', ...leftOut('garden')],
  ...villageKept,
}

/** Under a roof, in the water, or somebody, or white to begin with. Snow does not lie on them. */
export const SHELTERED: Partial<Record<RoomId, readonly string[]>> = {
  garden: ['cat', 'on-the-step', 'garage-door', 'mending', 'for-sale', 'window-box'],
  street: ['cat', 'letterbox', 'lane-gate', 'works-door', 'tram', 'plan-tram', 'shop'],
  harbour: ['cat', 'quest-gull-at-work', 'notice', 'tide-clock', 'lighthouse-door', 'crab', 'gull', 'jetty-gull', 'cormorant', 'seal', 'bench', 'tram', 'plan-tram', 'fenders'],
  allotments: ['cat', 'clock', 'hour-hand', 'minute-hand', 'marrow', 'rosette', 'cup', 'bench', 'crow', 'crow-with-hand', 'crow-on-arm', 'beans', 'sunflowers', 'lavender', 'maize'],
  tideline: ['cat', 'sea', 'groyne', 'crab', 'buoy', 'boat', 'gull-by-the-sea', 'gull-with-a-chip', 'gull-by-the-dinghy'],
  sandbank: ['mags', 'seal-one', 'seal-two', 'seal-three', 'post-gull'],
  pier: ['cat', 'lamp-gull', 'bench-gull', 'end-gull', 'tram', 'plan-tram'],
  station: ['cat', 'quest-white-stones', 'booth', 'model-railway', 'hour-hand', 'minute-hand', 'departures', 'ticket-machine', 'lost-property', 'tea-bar', 'tea-table', 'photographer', 'peerer', 'works-door', 'works-crank', 'works-name', 'levers', 'pigeon-0', 'pigeon-1', 'pigeon-2', 'pigeon-3', 'pigeon-4', 'tram', 'plan-tram'],
  observatory: ['cat', 'sheep-lying', 'sheep-hiding', 'sheep-west', 'sheep-east', 'sheep-top'],
  ...villageSheltered,
}

/** Made of snow already, or too low for any to show. */
const SNOWY = ['month-snowman', 'month-snowdrops', 'month-robin', 'month-wreath']

/**
 * A thing as it looks today: dyed for the month unless it is only paint, and with snow on it if it is out in it. What a
 * month brings is drawn in that month's colours to begin with.
 */
export function paintedFor(dress: Dress, id: RoomId, sprite: Sprite & Partial<MonthThing>, paint: () => HTMLCanvasElement): HTMLCanvasElement {
  return wearing(dress, () => {
    const painted = sprite.on || KEPT[id]?.includes(sprite.name) ? asItIs(paint) : paint()
    const isUnder = SHELTERED[id]?.includes(sprite.name) || SNOWY.includes(sprite.sheet ?? '')
    return dress.where === 'indoors' || sprite.layer || sprite.isLit || isUnder ? painted : settled(painted)
  })
}
