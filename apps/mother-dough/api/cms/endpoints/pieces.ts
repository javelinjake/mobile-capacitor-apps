import type { Piece } from '@ld/mother-dough-core'
import type { Endpoint, PayloadRequest } from 'payload'
import { clientAddress, consumeRateLimit, serverNow } from '@ld/backend'
import { MINUTE } from '@ld/mother-dough-core'
import { APIError } from 'payload'
import { nextOrphan, pieceWithCode } from '../family/pieces'

// What somebody sees before they have a starter, and so before they are anybody: no account is made to look at a link.
// Only names that go on labels are in the answers. They are limited by network address, so codes can't be tried in bulk.

function looking(path: string, read: (req: PayloadRequest, now: number) => Promise<Piece>): Endpoint {
  return {
    path,
    method: 'get',
    handler: async (req) => {
      const { allowed } = await consumeRateLimit(req.payload, { key: `pieces:${clientAddress(req)}`, limit: 60, windowMs: MINUTE })
      if (!allowed)
        throw new APIError('Too many requests. Try again shortly.', 429)
      return Response.json(await read(req, serverNow(req)), { headers: { 'Cache-Control': 'no-store' } })
    },
  }
}

export const pieceEndpoints: Endpoint[] = [
  looking('/game/piece/:code', (req, now) => pieceWithCode(req, req.routeParams?.code, now)),
  looking('/game/orphan', nextOrphan),
]
