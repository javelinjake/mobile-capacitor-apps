import type { Kept } from '@/game/kept'
import { village } from '@ld/little-fixing-core'
import { createKeyValueStorage } from '@ld/native'
import { getGame, openVillage } from '@/game/game'
import { createGameStore } from '@/game/store'

/** The village you had really played, while you look round the stored ones. Kept as carefully as the one you are in: two copies, each checked. */
const own = createGameStore(village, createKeyValueStorage('lf-own'))

/** Yours, if it has been put to one side. */
export async function ownVillage(): Promise<Kept | null> {
  const found = await own.load()
  return found.kind === 'loaded' ? found.value : null
}

/**
 * Into a stored village. The first time, yours is put to one side before anything else happens, and after that whatever is
 * there is never written over. False when it could not be, or when what is there cannot be read: then the village you are in
 * may be the only copy of yours, and nothing has changed.
 */
export async function skipTo(stored: Kept): Promise<boolean> {
  const game = getGame()
  if (!game)
    return false
  const found = await own.load()
  if (found.kind !== 'loaded' && !(found.kind === 'empty' && (await own.save(game.session.kept())).ok))
    return false
  await openVillage(stored)
  return true
}

/** Yours again. The copy goes only once the village itself has been written down. */
export async function goBack(): Promise<boolean> {
  const kept = await ownVillage()
  if (!kept)
    return false
  if (await openVillage(kept))
    await own.reset()
  return true
}
