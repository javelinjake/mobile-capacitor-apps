import type { Save } from '@ld/little-fixing-core'
import type { Kept } from '@/game/kept'
import { scenes, village } from '@ld/little-fixing-core'
import { goneIn } from './down-the-line'

/** For tests of what comes after the light. */

export const LENS_ROOM = { room: 'lens-room', at: { x: 4, y: 3 }, facing: 'up' } as const satisfies Kept['here']
export const QUAY = { room: 'harbour', at: { x: 21, y: 13 }, facing: 'up' } as const satisfies Kept['here']
export const KITCHEN = { room: 'kitchen', at: { x: 6, y: 6 }, facing: 'left' } as const satisfies Kept['here']

/** Everything the chapter tells you itself, so that a test can say what has been heard. */
const OF_THE_CHAPTER = ['another-light', 'answering', 'by-heart', 'merrin-comes-over']
const DAY_IT_CAME_BACK = 45

/** Everything at home mended by the end of October, and these of the chapter’s jobs with them. It is January, unless you say otherwise. */
export function winterSave(partsIn: string[] = [], { seen = [], ...patch }: Partial<Save> = {}): Partial<Save> {
  return {
    day: 57,
    minute: 18 * 60,
    cash: 100,
    hasTicket: true,
    open: village.areas.map(({ id }) => id),
    place: 'works-3',
    fitted: { ...goneIn(village.parts.map(({ id }) => id), 5), ...goneIn(['lens-gear'], DAY_IT_CAME_BACK), ...goneIn(partsIn, 56) },
    seen: [...scenes.map(({ id }) => id).filter(id => !OF_THE_CHAPTER.includes(id)), ...partsIn.length > 0 ? ['another-light'] : [], ...partsIn.length > 1 ? ['answering'] : [], ...seen],
    ...patch,
  }
}

const SHUTTER = ['shutter-slats', 'shutter-handle']
export const UP_TO_THE_WHEEL = [...SHUTTER, 'code-wheel', 'chart-clips']
export const UP_TO_THE_RING = [...UP_TO_THE_WHEEL, 'pump-flap', 'fog-horn-reed', 'mooring-ring']
/** In February, with the wheel made. The light has HELLO for you, and none of it has been read. */
export const helloSave = (patch: Partial<Save> = {}) => winterSave(UP_TO_THE_WHEEL, { day: 66, ...patch })
