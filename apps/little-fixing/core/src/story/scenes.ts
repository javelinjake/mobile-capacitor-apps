import type { Scene } from './types'
import { gateScenes } from './book'
import { chapterScenes } from './chapters'
import { beginning } from './scenes/beginning'
import { ending } from './scenes/ending'
import { hill } from './scenes/hill'
import { joining } from './scenes/joining'
import { moments } from './scenes/moments'
import { railcar } from './scenes/railcar'
import { thankYous } from './scenes/rewards'
import { van } from './scenes/van'
import { villageScenes } from './villages'

/**
 * Every scene. The order matters when two are due at once: the first one with somebody in it is where they are waiting,
 * so the story comes before the small moments, and the chapters after it, what happens down the line and the thank yous come in between.
 */
export const scenes: Scene[] = [...beginning, ...hill, ...ending, ...joining, ...chapterScenes, ...villageScenes, ...railcar, ...thankYous, ...moments, ...van, ...gateScenes]
