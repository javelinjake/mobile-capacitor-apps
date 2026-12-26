import type { Scene } from './types'
import { beginning } from './scenes/beginning'
import { ending } from './scenes/ending'
import { hill } from './scenes/hill'
import { joining } from './scenes/joining'
import { moments } from './scenes/moments'
import { van } from './scenes/van'

/**
 * Every scene. The order matters when two are due at once: the first one with somebody in it is where they are waiting,
 * so the story comes before the small moments.
 */
export const scenes: Scene[] = [...beginning, ...hill, ...ending, ...joining, ...moments, ...van]
