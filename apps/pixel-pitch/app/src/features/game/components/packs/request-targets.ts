import type { AlbumSet, GameConfig, GameResponse, Player, RequestKind } from '@ld/pixel-pitch-core'
import { albumSets, packPool, SKILL_IDS } from '@ld/pixel-pitch-core'
import { nationName } from '../../lib/chemistry'

/** What each kind of Player Request is called, and what it asks the manager to choose. */
export const REQUEST_WORDS: Record<RequestKind, { label: string, pick: string }> = {
  duplicate: { label: 'A copy of your player', pick: 'Which player' },
  skill: { label: 'A skill', pick: 'Which skill' },
  position: { label: 'A position', pick: 'Which position' },
  nation: { label: 'A nation', pick: 'Which nation' },
  team: { label: 'An album team', pick: 'Which team' },
  collection: { label: 'Missing from your album', pick: 'Which team' },
}

export interface RequestTarget {
  value: string
  label: string
}

const byLabel = (a: RequestTarget, b: RequestTarget) => a.label.localeCompare(b.label)

/** The choices for a kind of request: the club's own footballers who can still merge, the skills, positions, nations or album teams. */
export function requestTargets(kind: RequestKind, game: GameResponse, catalogue: readonly Player[], lookup: (id: string) => Player | undefined, config: GameConfig): RequestTarget[] {
  const sets: AlbumSet[] = albumSets(catalogue, config)
  switch (kind) {
    case 'duplicate':
      return game.cards
        .filter(card => card.stars < config.cards.maxStars && lookup(card.playerId))
        .map(card => ({ value: card.playerId, label: `${lookup(card.playerId)!.name} · ${'★'.repeat(card.stars)}` }))
        .sort(byLabel)
    case 'skill':
      return SKILL_IDS.map(id => ({ value: id, label: config.skills.defs[id].name })).sort(byLabel)
    case 'position':
      return [{ value: 'GK', label: 'Goalkeeper' }, { value: 'DEF', label: 'Defender' }, { value: 'MID', label: 'Midfielder' }, { value: 'FWD', label: 'Forward' }]
    case 'nation':
      return [...new Set(packPool(catalogue, config).map(player => player.nation))].map(nation => ({ value: String(nation), label: nationName(nation) })).sort(byLabel)
    case 'team':
      return sets.map(set => ({ value: set.id, label: set.name }))
    case 'collection': {
      const collected = new Set(game.club.state.album.collected)
      return sets
        .filter(set => set.playerIds.some(id => !collected.has(id)))
        .map(set => ({ value: set.id, label: `${set.name} · ${set.playerIds.filter(id => !collected.has(id)).length} missing` }))
    }
  }
}
