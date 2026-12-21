import type { GameKind, GameMessage } from '@ld/roomsnug-core'
import type { HostOptions } from './seat'

/**
 * The message that starts a game, from the host's saved choices. The lobby and Play again both use it, so a game
 * started again is set up the same way. `packId` is a paid quiz pack; the starter pack is the default.
 */
export function startMessage(kind: GameKind, options: HostOptions, packId?: string): Extract<GameMessage, { t: 'host.start' }> {
  const paidPack = packId && packId !== 'starter' ? packId : undefined
  return {
    t: 'host.start',
    game: kind,
    extraTime: options.extraTime,
    ...(packId ? { packId } : {}),
    // A paid pack has its own questions, so its category is always all of them.
    ...(kind === 'quiz' ? { pace: options.pace, category: paidPack ? 'mixed' : options.category } : {}),
    ...(kind === 'picture' ? { variant: options.camera } : {}),
  }
}
