import type { Direction } from '@ld/little-fixing-core'

const KEYS: Record<Direction, string> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }

/**
 * Upright, the handheld's arrows are in sight under an open page. Whatever on that page is marked `data-arrows` gets a press
 * of one as if it came from a keyboard, so a page that works with the arrow keys works with a thumb as well.
 */
export function pressArrow(page: ParentNode | null, direction: Direction) {
  page?.querySelector('[data-arrows]')?.dispatchEvent(new KeyboardEvent('keydown', { key: KEYS[direction], bubbles: true, cancelable: true }))
}
