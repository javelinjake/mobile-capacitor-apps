import type { FounderId, JarRecord, KeptStarter, LookId, Refusal } from '@ld/mother-dough-core'
import type { PayloadRequest, Where } from 'payload'
import type { NameStatus } from '../collections/keepers'
import { toPayloadId } from '@ld/backend'
import { APIError } from 'payload'

// Reading and writing starters and their keepers. Server code reads with overrideAccess and decides what to answer.

export type Ref = number | { id: number }
export const idOf = (ref: Ref) => typeof ref === 'object' ? ref.id : ref
export const time = (date: string) => Date.parse(date)
export const date = (at: number) => new Date(at).toISOString()

export interface StarterDoc { id: number, parent?: Ref | null, founder: FounderId, generation: number, born: string, foundedAs?: string | null }
export interface KeeperDoc {
  id: number
  owner: Ref
  starter: Ref
  name: string
  nameStatus: NameStatus
  reports: number
  town?: string | null
  look: LookId
  record: JarRecord
  livingUntil: string
  homeAt: string
  lastSplitAt?: string | null
}
export interface GiftDoc { id: number, from: Ref, code: string, sentAt: string, shelfAt: string, openedAt?: string | null, became?: Ref | null }

interface Docs { 'starters': StarterDoc, 'keepers': KeeperDoc, 'gifts': GiftDoc, 'name-reports': { id: number, owner: Ref, starter: Ref, name: string } }
type Slug = keyof Docs

/** Every call goes in the action's transaction, by way of `req`, and answers ids rather than whole relations. */
export function table<S extends Slug>(req: PayloadRequest, collection: S) {
  return {
    async find(where: Where, { limit = 1, sort }: { limit?: number, sort?: string } = {}): Promise<Docs[S][]> {
      const { docs } = await req.payload.find({ collection, where, limit, sort, pagination: false, depth: 0, overrideAccess: true, req })
      return docs as unknown as Docs[S][]
    },
    async first(where: Where): Promise<Docs[S] | undefined> {
      return (await this.find(where))[0]
    },
    async count(where: Where): Promise<number> {
      return (await req.payload.count({ collection, where, overrideAccess: true, req })).totalDocs
    },
    async create(data: Omit<Docs[S], 'id'>): Promise<Docs[S]> {
      return await req.payload.create({ collection, data: data as never, depth: 0, overrideAccess: true, req }) as unknown as Docs[S]
    },
    async change(id: number, data: Partial<Docs[S]>): Promise<Docs[S]> {
      return await req.payload.update({ collection, id, data: data as never, depth: 0, overrideAccess: true, req }) as unknown as Docs[S]
    },
  }
}

/** Payload's id for the caller. Better Auth's is a string. */
export const me = (req: PayloadRequest) => Number(toPayloadId(req.payload, req.user!.id))
export const myKeeper = (req: PayloadRequest) => table(req, 'keepers').first({ owner: { equals: me(req) } })

export function refuse(code: Refusal, message: string, status = 400): APIError {
  return new APIError(message, status, { code }, true)
}

/** The caller's keeper, or a refusal if they haven't got a starter. */
export async function requireKeeper(req: PayloadRequest): Promise<KeeperDoc> {
  const keeper = await myKeeper(req)
  if (!keeper)
    throw refuse('nobody-home', 'There’s nobody in your jar.', 404)
  return keeper
}

/** Whether anybody but his own keeper may read his name. */
export const isNameShown = ({ nameStatus }: Pick<KeeperDoc, 'nameStatus'>) => nameStatus === 'fine' || nameStatus === 'allowed'

/** A player's own starter, whole, as a new phone needs him. */
export async function keptStarter(req: PayloadRequest, keeper: KeeperDoc): Promise<KeptStarter> {
  const starter = (await table(req, 'starters').first({ id: { equals: idOf(keeper.starter) } }))!
  return {
    id: String(starter.id),
    name: keeper.name,
    isNameHidden: !isNameShown(keeper),
    parent: starter.parent ? String(idOf(starter.parent)) : null,
    generation: starter.generation,
    founder: starter.founder,
    born: time(starter.born),
    record: keeper.record,
  }
}
