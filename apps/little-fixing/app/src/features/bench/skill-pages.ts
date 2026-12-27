import type { SKILLS } from '@ld/little-fixing-core'
import type { SkillPages } from './skill-page'
import { FitPage } from './fit/FitPage'
import { GearsPage } from './gears/GearsPage'
import { LayerPage } from './layer/LayerPage'
import { PlatePage } from './plate/PlatePage'
import { ShapePage } from './shape/ShapePage'
import { WayPage } from './way/WayPage'

/** The page for each skill in the game. See `skill-page.ts` for how to make one. */
export const SKILL_PAGES: SkillPages<keyof typeof SKILLS> = {
  fit: FitPage,
  layer: LayerPage,
  plate: PlatePage,
  way: WayPage,
  shape: ShapePage,
  gears: GearsPage,
}
