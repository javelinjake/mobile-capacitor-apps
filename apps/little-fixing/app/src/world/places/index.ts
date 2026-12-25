import type { RoomId } from '@ld/little-fixing-core'
import type { Place } from './types'
import { allotments } from './allotments'
import { harbour } from './harbour'
import { hill } from './hill'
import { home } from './home'
import { homeMore } from './home-more'
import { lighthouse } from './lighthouse'
import { pier } from './pier'
import { railcar } from './railcar'
import { station } from './station'
import { street } from './street'
import { streetInsides } from './street-insides'
import { tram } from './tram'
import { villagePlaces } from './villages'
import { works } from './works'

/** How every place looks. */
export const places: Record<RoomId, Place> = { ...home, ...homeMore, ...street, ...streetInsides, ...harbour, ...allotments, ...station, ...tram, ...railcar, ...pier, ...works, ...hill, ...lighthouse, ...villagePlaces }
