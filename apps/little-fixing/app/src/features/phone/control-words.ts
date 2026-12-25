import type { Prefs, Shape } from '@/lib/prefs'

/** What the choices on the Controls page are called. */
export const WALK_WORDS = { arrows: 'Arrows', joystick: 'Joystick', follow: 'Follows thumb', tap: 'Just tap' } as const
export const SIZE_WORDS = { small: 'Small', medium: 'Medium', large: 'Large' } as const
export const WAY_WORDS = { any: 'Either', portrait: 'Upright', landscape: 'Sideways' } as const

/** "Arrows, medium, A and B on the right": the way up you are holding it. */
export function controlsInShort(prefs: Prefs, shape: Shape): string {
  const { walk, size } = prefs[shape]
  return `${WALK_WORDS[walk]}, ${SIZE_WORDS[size].toLowerCase()}, A and B on the ${prefs.isSwapped ? 'left' : 'right'}`
}
