import type { ActionContext } from '@ld/backend'
import type { RefusalCode } from '@ld/one-lap-core'
import { APIError } from 'payload'

/** What reading needs of an action: a timed job has these and no caller. */
export type Reads = Pick<ActionContext, 'payload' | 'req'>

/** Server code reads and writes with its own rights, and decides itself what anyone is told. */
export const server = { depth: 0, overrideAccess: true } as const

export const me = (ctx: ActionContext) => Number(ctx.user.id)

type Ref = number | { id: number }
export const idOf = (ref: Ref) => (typeof ref === 'object' ? ref.id : ref)
export const ownerOf = (doc: { owner: Ref }) => idOf(doc.owner)

/** Says no, in words for the player and a code for the app. */
export const refuse = (code: RefusalCode, message: string, status = 400) => new APIError(message, status, { code }, true)

/** Asking for something that changes nothing: no Idempotency-Key, and often. */
export const asking = { idempotent: false, rateLimit: { limit: 120, windowMs: 60_000 } } as const
