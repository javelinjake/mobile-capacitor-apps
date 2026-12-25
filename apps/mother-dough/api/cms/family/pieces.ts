import type { FounderId, Piece } from '@ld/mother-dough-core'
import type { PayloadRequest } from 'payload'
import type { GiftDoc, StarterDoc } from './data'
import { findByInviteCode, lockName, lockRows } from '@ld/backend'
import { FAMILY, FIRST_LOOK, founderById, FOUNDERS, isFounderId } from '@ld/mother-dough-core'
import { date, idOf, isNameShown, refuse, table } from './data'
import { livingByFounder } from './tree'

// Pieces of starter that are waiting for somebody: gifts with a link, and orphans.

const NO_SUCH_PIECE = () => refuse('no-such-piece', 'There’s no piece at that link.', 404)

async function pieceOf(req: PayloadRequest, gift: GiftDoc, now: number): Promise<Piece> {
  const from = (await table(req, 'starters').first({ id: { equals: idOf(gift.from) } }))!
  const keeper = await table(req, 'keepers').first({ starter: { equals: from.id } })
  return {
    ref: gift.code,
    isOpened: Boolean(gift.openedAt),
    from: { id: String(from.id), name: keeper && isNameShown(keeper) ? keeper.name : null, look: keeper?.look ?? FIRST_LOOK },
    founder: from.founder,
    generation: from.generation + 1,
    living: (await livingByFounder(req, now)).get(from.founder) ?? 0,
  }
}

/** What a link shows, before anybody has taken the piece or after. */
export async function pieceWithCode(req: PayloadRequest, code: unknown, now: number): Promise<Piece> {
  const gift = await findByInviteCode<GiftDoc>(req, { collection: 'gifts', field: 'code', code })
  if (!gift)
    throw NO_SUCH_PIECE()
  return pieceOf(req, gift as GiftDoc, now)
}

/**
 * With nothing on the shelf there is still somebody to adopt: a piece straight from one of the twelve the game made up.
 * It is from the biggest family that isn't a crowd yet, so newcomers meet people rather than start twelve empty trees.
 */
function pieceFromTheGame(living: Map<FounderId, number>): Piece {
  const count = (id: FounderId) => living.get(id) ?? 0
  const [biggest] = FOUNDERS.filter(({ id }) => count(id) < FAMILY.niceSize).sort((a, b) => count(b.id) - count(a.id))
  const founder = biggest ?? [...FOUNDERS].sort((a, b) => count(a.id) - count(b.id))[0]!
  return { ref: founder.id, isOpened: false, from: { id: founder.id, name: null, look: founder.look }, founder: founder.id, generation: 1, living: count(founder.id) }
}

/** The one who has been on the shelf the longest, or a piece from the game. */
export async function nextOrphan(req: PayloadRequest, now: number): Promise<Piece> {
  const [gift] = await table(req, 'gifts').find({ and: [{ openedAt: { exists: false } }, { shelfAt: { less_than_equal: date(now) } }] }, { sort: 'shelfAt' })
  return gift ? pieceOf(req, gift, now) : pieceFromTheGame(await livingByFounder(req, now))
}

/** One of the twelve, put in the tree the first time anybody has a piece of him. */
async function plantFounder(req: PayloadRequest, id: FounderId): Promise<StarterDoc> {
  const starters = table(req, 'starters')
  const planted = await starters.first({ foundedAs: { equals: id } })
  if (planted)
    return planted
  await lockName(req, `founder:${id}`)
  return await starters.first({ foundedAs: { equals: id } })
    ?? await starters.create({ parent: null, founder: id, generation: 0, born: `${founderById(id).since}-01-01T00:00:00.000Z`, foundedAs: id })
}

/**
 * Takes a piece, so nobody else can: puts a new starter in the tree, under the one it came from. Two people opening the
 * same link at once are taken one after the other, and the second is told that it has gone.
 */
export async function takePiece(req: PayloadRequest, ref: unknown, now: number): Promise<StarterDoc> {
  const plant = (parent: StarterDoc) => table(req, 'starters').create({ parent: parent.id, founder: parent.founder, generation: parent.generation + 1, born: date(now) })
  if (isFounderId(ref))
    return plant(await plantFounder(req, ref))

  const found = await findByInviteCode<GiftDoc>(req, { collection: 'gifts', field: 'code', code: ref })
  if (!found)
    throw NO_SUCH_PIECE()
  await lockRows(req, 'gifts', 'id', found.id)
  const gift = (await table(req, 'gifts').first({ id: { equals: found.id } }))!
  if (gift.openedAt)
    throw refuse('already-opened', 'Somebody’s already taken that piece home.', 409)
  const starter = await plant((await table(req, 'starters').first({ id: { equals: idOf(gift.from) } }))!)
  await table(req, 'gifts').change(gift.id, { openedAt: date(now), became: starter.id })
  return starter
}
