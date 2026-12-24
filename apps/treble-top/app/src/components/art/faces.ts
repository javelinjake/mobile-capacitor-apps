import type { LandlordId } from '@ld/treble-top-core'
import dot from '@/assets/landlords/dot.svg'
import norm from '@/assets/landlords/norm.svg'
import sheila from '@/assets/landlords/sheila.svg'
import stan from '@/assets/landlords/stan.svg'
import trev from '@/assets/landlords/trev.svg'
import twins from '@/assets/landlords/twins.svg'

/** The address of each landlord’s drawing. */
export const FACES: Record<LandlordId, string> = { sheila, twins, norm, dot, stan, trev }
