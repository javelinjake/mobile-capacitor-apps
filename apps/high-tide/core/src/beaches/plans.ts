import type { BeachPlan } from '../tide/types'
import { CHANNELS } from './channels'
import { NIGHT_TIDES } from './night-tides'
import { PADDLING } from './paddling'
import { RIVER_MOUTHS } from './river-mouths'
import { ROCKS } from './rocks'
import { STORMS } from './storms'

/** Every beach in order, before the solver has said what its third star takes. */
export const PLANS: readonly BeachPlan[] = [...PADDLING, ...CHANNELS, ...ROCKS, ...STORMS, ...NIGHT_TIDES, ...RIVER_MOUTHS]
