import type { Save } from '@ld/little-fixing-core'
import type { Brush } from '../paint'
import { isNeatJob, village } from '@ld/little-fixing-core'
import { icon } from '../icons'
import { box, outlined, picture } from '../paint'

/** The board over your desk, with room on it for one of everything. */

const ACROSS = 12
const DOWN = 5
/** From one hook to the next. A part is seven wide from over here, which is every other pixel of its icon. */
const HOOK = { x: 7, y: 8 }
const PART = 7
const EDGE = 2
export const PEGBOARD = { width: ACROSS * HOOK.x + EDGE * 2 + 1, height: DOWN * HOOK.y + EDGE }

const placeOf = (hook: number) => ({ x: EDGE + (hook % ACROSS) * HOOK.x, y: EDGE - 1 + Math.floor(hook / ACROSS) * HOOK.y })

/** The board itself, bare, with a hole for every hook. */
export function pegboard(brush: Brush, x: number, y: number) {
  outlined(brush, '#D5995D', x, y, PEGBOARD.width, PEGBOARD.height)
  box(brush, '#EDBB80', x + 1, y + 1, PEGBOARD.width - 2, 1)
  box(brush, '#B87F48', x + 1, y + PEGBOARD.height - 2, PEGBOARD.width - 2, 1)
  for (let hook = 0; hook < ACROSS * DOWN; hook++) {
    const hole = placeOf(hook)
    box(brush, '#A8713C', x + hole.x + 3, y + hole.y + 3, 1, 1)
  }
}

/** After a part’s name, when its hook is brass. */
const BRASS = '*'

const named = new WeakMap<Save['fitted'], string>()

/** What is hanging on each hook, all in one name: a different one whenever the board would look different. Asked every frame. */
export function pegNames(save: Save): string {
  const names = named.get(save.fitted) ?? village.parts.map(({ id }) => save.fitted[id] ? `${id}${isNeatJob(village, save, id) ? BRASS : ''}` : '').join('/')
  named.set(save.fitted, names)
  return names
}

/** What is hanging on it, each on its own hook, from `pegNames`. An empty name is a bare hook. */
export function paintPegs(names: string) {
  return picture(PEGBOARD.width, PEGBOARD.height, (brush) => {
    names.split('/').forEach((name, hook) => {
      if (!name)
        return
      const { x, y } = placeOf(hook)
      const isBrass = name.endsWith(BRASS)
      brush.drawImage(icon(isBrass ? name.slice(0, -BRASS.length) : name), x, y, PART, PART)
      if (isBrass) {
        box(brush, '#FFD34D', x + 2, y, 3, 1)
        box(brush, '#FFF3DC', x + 2, y, 1, 1)
      }
    })
  })
}
