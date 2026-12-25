import type { Brush } from '../paint'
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

/** What is hanging on it, each on its own hook. An empty name is a bare hook. */
export function paintPegs(parts: readonly string[]) {
  return picture(PEGBOARD.width, PEGBOARD.height, (brush) => {
    parts.forEach((part, hook) => {
      if (!part)
        return
      const { x, y } = placeOf(hook)
      brush.drawImage(icon(part), x, y, PART, PART)
    })
  })
}
