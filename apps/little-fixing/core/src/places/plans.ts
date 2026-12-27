import type { PlanId } from '../rules/plan-list'
import type { Save } from '../rules/types'
import type { Door, Room, RoomId, Standing, Thing } from './types'
import { isSandbankOpen } from '../rules/beach'
import { arePlansOut, isBuilt, isPeggedOut } from '../rules/plans'
import { NOT_ASKED_YET } from '../story/plans'
import { tiles } from './types'

/**
 * Where the village plans go up, and the board they are pinned to. Nothing is there until there are pegs in, except the
 * plinth, which is what the last of them is for. Each stands clear of the way through, of where anybody stands, and of
 * what the big days put out. Two of them are a way to somewhere: there is no door until they are done.
 */

type Spot = [x: number, y: number, width?: number, height?: number]

function place(plan: PlanId, at: Spot, tap: Spot, when: (save: Save) => boolean = save => isPeggedOut(save, plan)): Thing {
  return { id: `plan-${plan}`, at: tiles(...at), tap: tiles(...tap), use: { kind: 'plan', plan }, when }
}
const whileBuilding = (plan: PlanId) => (save: Save) => isPeggedOut(save, plan) && !isBuilt(save, plan)
const onceBuilt = (plan: PlanId) => (save: Save) => isBuilt(save, plan)

const added: Partial<Record<RoomId, { things?: Thing[], doors?: Door[], entrances?: Record<string, Standing> }>> = {
  'post-office': {
    things: [{ id: 'plans-board', at: tiles(8, 6, 2), tap: tiles(8, 4, 2, 2), use: { kind: 'plans' }, when: arePlansOut }],
  },
  'street': {
    things: [
      // The ladder is in the lane, against the side of the post office.
      place('vane', [5, 7], [3, 4, 3, 3]),
      place('lights', [21, 9], [21, 8]),
      place('roof', [36, 12], [36, 10, 1, 2]),
      // The tins go home with whoever brought them. The coat is on the tram.
      place('coat', [30, 18], [30, 18], whileBuilding('coat')),
      place('slide', [31, 12, 2], [31, 10, 2, 2]),
      place('small-village', [23, 18, 3, 2], [23, 17, 3]),
    ],
  },
  'harbour': {
    things: [
      place('bench', [33, 7, 2], [33, 6, 2]),
      place('stones', [34, 1], [34, 0], whileBuilding('stones')),
      place('plinth', [2, 9, 2, 2], [2, 7, 2, 2], arePlansOut),
    ],
    doors: [{
      at: tiles(34, 1),
      tap: tiles(34, 0),
      name: 'The stepping stones',
      to: { room: 'sandbank', entrance: 'from-stones' },
      when: onceBuilt('stones'),
      shut: save => isSandbankOpen(save) ? null : { says: [NOT_ASKED_YET] },
    }],
    entrances: { 'from-stones': { at: { x: 34, y: 3 }, facing: 'down' } },
  },
  'sandbank': {
    doors: [{ at: tiles(22, 7), tap: tiles(23, 7), name: 'The stepping stones', to: { room: 'harbour', entrance: 'from-stones' }, when: onceBuilt('stones') }],
    entrances: { 'from-stones': { at: { x: 21, y: 7 }, facing: 'left' } },
  },
  'allotments': {
    things: [place('beds', [22, 24, 5], [22, 23, 5])],
    doors: [{ at: tiles(39, 22, 1, 2), name: 'The footpath over the hill', to: { room: 'observatory', entrance: 'from-footpath' }, when: onceBuilt('path') }],
    entrances: { 'from-footpath': { at: { x: 37, y: 22 }, facing: 'left' } },
  },
  'observatory': {
    things: [place('path', [25, 20], [25, 19])],
    doors: [{ at: tiles(26, 21), name: 'The footpath over the hill', to: { room: 'allotments', entrance: 'from-footpath' }, when: onceBuilt('path') }],
    entrances: { 'from-footpath': { at: { x: 24, y: 21 }, facing: 'left' } },
  },
  'pier': {
    things: [place('bandstand', [50, 11, 3, 2], [50, 9, 3, 2])],
  },
}

/** The room each of them is in. */
export const ROOM_OF_PLAN = Object.fromEntries(Object.entries(added).flatMap(([room, { things = [] }]) => things.flatMap(({ use }) => use.kind === 'plan' ? [[use.plan, room]] : []))) as Record<PlanId, RoomId>

/** The same maps, with these last: where two share a tile, A gets you what was there before. */
export function withPlans(rooms: Record<RoomId, Room>): Record<RoomId, Room> {
  const entries = Object.values(rooms).map((room): [RoomId, Room] => {
    const more = added[room.id]
    return [room.id, more
      ? { ...room, things: [...room.things, ...more.things ?? []], doors: [...room.doors, ...more.doors ?? []], entrances: { ...room.entrances, ...more.entrances } }
      : room]
  })
  return Object.fromEntries(entries) as Record<RoomId, Room>
}
