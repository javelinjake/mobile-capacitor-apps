import type { PartDefinition } from '../types'
import { allCells } from './helpers'
import { BODY, WINDOWS } from './parts-body'
import { BEAMS, BRICKS, PLATES, TILES } from './parts-bricks'
import { DETAILS, POWER } from './parts-details'
import { FITTINGS, WHEELS } from './parts-running'

/** Everything in the tray, in the order it is shown. An id is for ever: saved cars name their parts by it. */
export const PARTS: readonly PartDefinition[] = [...BRICKS, ...PLATES, ...TILES, ...BEAMS, ...BODY, ...WINDOWS, ...FITTINGS, ...WHEELS, ...POWER, ...DETAILS]

export { allCells }
