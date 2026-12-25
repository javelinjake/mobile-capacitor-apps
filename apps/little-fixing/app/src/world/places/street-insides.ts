import type { RoomId } from '@ld/little-fixing-core'
import type { Place } from './types'
import { cafe } from './cafe'
import { cottage } from './cottage'
import { flats } from './flats'
import { postOffice } from './post-office'
import { shop } from './shop'

/** Behind the doors on the high street. */
export const streetInsides = {
  'post-office': postOffice,
  cafe,
  cottage,
  flats,
  shop,
} satisfies Partial<Record<RoomId, Place>>
