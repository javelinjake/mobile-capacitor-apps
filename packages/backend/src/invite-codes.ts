import type { PayloadRequest, Where } from 'payload'
import { randomInt } from 'node:crypto'
import { asSlug } from './loose'

/** No 0/O or 1/I/L to misread: 30 letters, so six of them make about 700 million codes. */
export const INVITE_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ2345679'

const MAX_ATTEMPTS = 8

/** A prefix as it appears in a code: lower case letters and digits, words joined with '-'. Up to 40 characters. */
export function inviteCodePrefix(prefix: string): string {
  return prefix.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '')
}

/**
 * The stored form of a code someone typed or followed a link with: the prefix in lower case, the random part in upper
 * case. Null when it is not shaped like a code (so a lookup never runs on junk).
 */
export function normaliseInviteCode(code: unknown): string | null {
  if (typeof code !== 'string')
    return null
  const trimmed = code.trim()
  if (trimmed.length === 0 || trimmed.length > 60)
    return null
  const split = trimmed.lastIndexOf('-')
  const prefix = split === -1 ? '' : trimmed.slice(0, split)
  const random = split === -1 ? trimmed : trimmed.slice(split + 1)
  if (!/^[A-Z0-9]{4,12}$/i.test(random))
    return null
  if (prefix && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(prefix))
    return null
  return prefix ? `${prefix.toLowerCase()}-${random.toUpperCase()}` : random.toUpperCase()
}

export interface CreateInviteCodeOptions {
  /** The collection that holds the codes (a league, a crew). */
  collection: string
  /** The text field the code is stored in. Give it a unique index. */
  field: string
  /** Random characters. Default 6. */
  length?: number
  /** Readable start, e.g. the group's name as a slug: `sunday-league-K7MQ2P`. */
  prefix?: string
}

/**
 * A new invite code no document in `collection` has: random characters from an unambiguous alphabet (`node:crypto`),
 * after an optional prefix. Tries again on a collision. Pass the action's `req` so it reads inside its transaction;
 * a unique index on the field is the backstop for two requests picking the same code at once.
 */
export async function createInviteCode(req: PayloadRequest, options: CreateInviteCodeOptions): Promise<string> {
  const length = options.length ?? 6
  if (!Number.isInteger(length) || length < 4 || length > 12)
    throw new Error('An invite code has 4 to 12 random characters.')
  const prefix = options.prefix ? inviteCodePrefix(options.prefix) : ''

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const random = Array.from({ length }, () => INVITE_CODE_ALPHABET[randomInt(INVITE_CODE_ALPHABET.length)]).join('')
    const code = prefix ? `${prefix}-${random}` : random
    const taken = await req.payload.count({ collection: asSlug(options.collection), where: { [options.field]: { equals: code } }, overrideAccess: true, req })
    if (taken.totalDocs === 0)
      return code
  }
  throw new Error('Could not find a free invite code.')
}

export interface FindByInviteCodeOptions {
  collection: string
  field: string
  /** What the person typed or the link carried. Anything not shaped like a code finds nothing. */
  code: unknown
  /** Further conditions, e.g. `{ closedAt: { exists: false } }`. */
  where?: Where
}

/**
 * The document with this invite code, or null. Case does not matter in the random part (people type codes in lower
 * case), and surrounding spaces are ignored. A server read (`overrideAccess`): answer the caller only what they may see.
 */
export async function findByInviteCode<T = Record<string, unknown>>(req: PayloadRequest, options: FindByInviteCodeOptions): Promise<(T & { id: number | string }) | null> {
  const code = normaliseInviteCode(options.code)
  if (!code)
    return null
  const match: Where = { [options.field]: { equals: code } }
  const found = await req.payload.find({
    collection: asSlug(options.collection),
    where: options.where ? { and: [match, options.where] } : match,
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  })
  return (found.docs[0] as unknown as T & { id: number | string }) ?? null
}
