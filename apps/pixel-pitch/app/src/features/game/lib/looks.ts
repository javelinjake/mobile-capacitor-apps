import type { ClubState, GameConfig, LookKind } from '@ld/pixel-pitch-core'

/** The colours of the look the club wears of a kind, or undefined for none. */
export function wornLook(state: Pick<ClubState, 'look'>, kind: LookKind, config: Pick<GameConfig, 'cosmetics'>) {
  const id = state.look[kind]
  return id ? config.cosmetics.coinLooks.find(entry => entry.id === id) : undefined
}
