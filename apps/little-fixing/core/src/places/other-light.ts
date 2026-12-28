import type { Save } from '../rules/types'
import type { Room, RoomId, Standing, Thing } from './types'
import { hasComeUp, isMerrinHere, isOtherLightOn } from '../rules/other-light'
import { tiles } from './types'

/**
 * What The Other Light puts in the lens room and along the harbour: something to look at out of the window, the eight jobs,
 * and where people stand. None of it is there until its turn comes. And the mat inside your front door, which every chapter
 * after this one uses as well.
 */

const job = (part: string, at: Thing['at'], tap?: Thing['at']): Thing => ({ id: part, at, ...tap ? { tap } : {}, use: { kind: 'part', part }, when: (save: Save) => hasComeUp(save, part) })

const added: Partial<Record<RoomId, { things: Thing[], spots: Record<string, Standing> }>> = {
  'kitchen': {
    // Just inside, beside the way in and never in it. It was always a mat. It is only worth a look once there has been a letter on it.
    things: [{ id: 'mat', at: tiles(4, 6), tap: tiles(4, 6, 2), use: { kind: 'mat' }, when: ({ letters }) => letters.length > 0 }],
    spots: { 'scene-by-heart': { at: { x: 6, y: 3 }, facing: 'right' } },
  },
  'lens-room': {
    things: [
      job('shutter-slats', tiles(3, 0), tiles(3, -2, 1, 2)),
      job('shutter-handle', tiles(2, 1), tiles(2, 0)),
      job('code-wheel', tiles(1, 7), tiles(1, 6)),
      // In the same window as the sea, so it is what you see when you look that way.
      { id: 'other-light', at: tiles(4, -1, 2), tap: tiles(4, -4, 2, 3), use: { kind: 'light' }, when: isOtherLightOn },
    ],
    spots: {
      'scene-another-light': { at: { x: 6, y: 1 }, facing: 'up' },
      'scene-another-light-2': { at: { x: 8, y: 1 }, facing: 'up' },
      'scene-answering': { at: { x: 4, y: 2 }, facing: 'left' },
      'scene-answering-2': { at: { x: 6, y: 1 }, facing: 'up' },
      'by-shutter-slats': { at: { x: 5, y: 1 }, facing: 'left' },
      'by-shutter-handle': { at: { x: 3, y: 3 }, facing: 'up' },
      'by-code-wheel': { at: { x: 3, y: 7 }, facing: 'left' },
    },
  },
  'harbour': {
    things: [
      job('chart-clips', tiles(1, 17), tiles(1, 16)),
      job('pump-flap', tiles(3, 19), tiles(3, 18)),
      job('fog-horn-reed', tiles(32, 14), tiles(32, 13)),
      job('mooring-ring', tiles(22, 9)),
      { id: 'merrins-boat', at: tiles(20, 11, 3), tap: tiles(20, 10, 3), use: { kind: 'part', part: 'skerry-handle' }, when: isMerrinHere },
    ],
    spots: {
      // Beside the boat, with room to walk past, and clear of whatever a big day puts at the end of the jetty.
      'jetty': { at: { x: 23, y: 10 }, facing: 'left' },
      'by-chart-clips': { at: { x: 2, y: 18 }, facing: 'up' },
      'by-pump-flap': { at: { x: 4, y: 19 }, facing: 'left' },
      'by-fog-horn-reed': { at: { x: 34, y: 14 }, facing: 'left' },
      'by-mooring-ring': { at: { x: 24, y: 10 }, facing: 'left' },
      'by-skerry-handle': { at: { x: 23, y: 10 }, facing: 'left' },
      'scene-merrin-comes-over': { at: { x: 23, y: 10 }, facing: 'down' },
      'scene-merrin-comes-over-2': { at: { x: 23, y: 18 }, facing: 'up' },
      'scene-merrin-comes-over-3': { at: { x: 26, y: 18 }, facing: 'up' },
      'scene-merrin-comes-over-4': { at: { x: 20, y: 18 }, facing: 'up' },
    },
  },
}

/** The same maps, with these first: where two share a tile, A gets you the newer. */
export function withOtherLight(rooms: Record<RoomId, Room>): Record<RoomId, Room> {
  const entries = Object.values(rooms).map((room): [RoomId, Room] => {
    const more = added[room.id]
    return [room.id, more ? { ...room, things: [...more.things, ...room.things], spots: { ...room.spots, ...more.spots } } : room]
  })
  return Object.fromEntries(entries) as Record<RoomId, Room>
}
