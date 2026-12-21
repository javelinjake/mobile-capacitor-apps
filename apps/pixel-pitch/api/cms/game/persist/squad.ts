import type { ClubState, OwnedCard } from '@ld/pixel-pitch-core'
import type { PayloadRequest } from 'payload'
import type { Card } from '../../../payload-types'
import type { GameInput, Outcome } from '../mutate-club'
import { NEW_CARD_PREFIX } from '@ld/pixel-pitch-core'

type CardSource = Card['source']

/** Creates, updates and deletes card documents to match `next`, and returns the ids new cards were given. */
async function writeCards(req: PayloadRequest, ownerId: number | string, before: OwnedCard[], next: OwnedCard[], source: CardSource) {
  const realIds = new Map<string, string>()
  const old = new Map(before.map(card => [card.id, card]))
  const kept = new Set(next.map(card => card.id))

  for (const card of before) {
    if (!kept.has(card.id))
      await req.payload.delete({ collection: 'cards', id: Number(card.id), overrideAccess: true, req })
  }
  for (const card of next) {
    if (card.id.startsWith(NEW_CARD_PREFIX)) {
      const created = await req.payload.create({
        collection: 'cards',
        data: { owner: Number(ownerId), playerId: card.playerId, stars: card.stars, trained: card.trained, copies: card.copies, source },
        depth: 0,
        overrideAccess: true,
        req,
      })
      realIds.set(card.id, String(created.id))
      continue
    }
    const previous = old.get(card.id)
    if (previous && (previous.stars !== card.stars || previous.trained !== card.trained || previous.copies !== card.copies))
      await req.payload.update({ collection: 'cards', id: Number(card.id), data: { stars: card.stars, trained: card.trained, copies: card.copies }, overrideAccess: true, req })
  }
  return realIds
}

/**
 * The squad step of a save: the action's cards, or the folded squad when old duplicate rows were folded on load and the
 * action left the cards alone, written as a diff against the rows as stored. New cards get their real ids, in the
 * squad and the line-up.
 */
export async function writeSquad<T>(req: PayloadRequest, ownerId: number | string, input: GameInput, outcome: Outcome<T>, state: ClubState): Promise<{ cards: OwnedCard[], state: ClubState }> {
  const next = outcome.cards ?? (input.stored ? input.cards : undefined)
  if (!next)
    return { cards: input.cards, state }
  const realIds = await writeCards(req, ownerId, input.stored ?? input.cards, next, outcome.source ?? 'pack')
  return {
    cards: next.map(card => ({ ...card, id: realIds.get(card.id) ?? card.id })),
    state: { ...state, lineup: state.lineup.map(id => (id !== null ? realIds.get(id) ?? id : null)) },
  }
}
