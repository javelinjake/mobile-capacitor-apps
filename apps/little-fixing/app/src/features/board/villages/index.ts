import type { Pitch } from '@ld/little-fixing-core'
import type { SetStall } from '../stall-people'
import { setStall } from '../stall-picture'
import { setLaneStall } from './much-rattling'
import { setStepStall } from './street'

/** Your stall, everywhere it goes. A village that gives you one is a file like the other, and a line here. */
export const stallPictures: Partial<Record<Pitch['area'], SetStall>> = {
  'pier': setStall,
  'street': setStepStall,
  'much-rattling': setLaneStall,
}
