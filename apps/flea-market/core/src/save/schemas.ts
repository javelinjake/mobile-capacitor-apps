import type { Place } from '../day/types'
import { z } from 'zod'
import { LAST_STEP, LINES } from '../goods/things'
import { STALL } from '../numbers'

/** More than anybody could do with 46 things, however much they moved them about. */
const MOST_MOVES = 2000
const DEAREST = 1000

const at = z.number().int().min(0).max(STALL.spaces - 1)
export const placeSchema = z.union([z.literal(0), z.literal(1), z.literal(2)]) satisfies z.ZodType<Place>
const price = z.number().positive().max(DEAREST)

export const thingSchema = z.object({
  line: z.number().int().min(0).max(LINES.length - 1),
  step: z.number().int().min(0).max(LAST_STEP),
})

export const heldSchema = thingSchema.extend({ id: z.number().int().nonnegative() })

export const boardSchema = z.array(heldSchema.nullable()).max(STALL.spaces)

export const facingSchema = z.object({ at, place: placeSchema })

export const moveListSchema = z.array(z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('van') }),
  z.object({ kind: z.literal('put'), from: at, to: at }),
  z.object({ kind: z.literal('scrap'), at }),
  z.object({ kind: z.literal('ask'), at, place: placeSchema, price }),
  z.object({ kind: z.literal('take'), at, place: placeSchema }),
])).max(MOST_MOVES)
