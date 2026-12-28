import type { Item } from './items'
import type { PlasticId } from './types'
import numbers from './sending.json'

/** Small things that somebody far off has printed for you. They go on the shelf in your room, and nobody would dream of selling one. */
export const gifts: readonly Item[] = (numbers.gifts as { id: string, name: string, plastic: PlasticId }[]).map(gift => ({ ...gift, minutes: 0, sells: 0, big: false }))
