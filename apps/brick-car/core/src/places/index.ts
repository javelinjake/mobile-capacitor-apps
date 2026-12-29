import type { EnvironmentDefinition, PlaceId } from '../environment'
import { GARAGE } from './garage'
import { GARDEN } from './garden'
import { KITCHEN } from './kitchen'
import { LOUNGE } from './lounge'
import { STREET } from './street'

export { CRASH, DROP, GARAGE, SMASH, TOWERS } from './garage'
export { GARDEN } from './garden'
export { KITCHEN, KITCHEN_RAMP } from './kitchen'
export { LOUNGE, LOUNGE_COURSE, LOUNGE_RAMP } from './lounge'
export { MODEL_SIZES } from './models'
export type { ModelId } from './models'
export { DERBY, DERBY_FINISH, LEAP, SKI, STREET, STREET_COURSE } from './street'

export const ENVIRONMENT_DEFINITIONS: Record<PlaceId, EnvironmentDefinition> = { kitchen: KITCHEN, garden: GARDEN, lounge: LOUNGE, garage: GARAGE, street: STREET }

/** Every place, in the order they are shown. */
export const PLACES: readonly PlaceId[] = ['kitchen', 'lounge', 'garage', 'garden', 'street']
