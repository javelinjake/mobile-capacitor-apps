import type { OwnedCard } from './cards'
import type { PlayerLookup } from './club'
import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import type { Fielded, ScoreOptions } from './lineup'
import type { MatchOutcome } from './match'
import type { FormationId, Position } from './positions'
import { lineupForMatch } from './club'
import { scoreLineup } from './lineup'
import { playMatch } from './match'
import { FORMATIONS } from './positions'

// A line-up snapshot: a player's five as they stood at a moment, with each slot's fielded player (rating, positions,
// nation, album team) and the album bonus. The crew games play a kick-off with the snapshot in force at that moment,
// so a change after kick-off (or a card trained since) never reaches back. The api stores one each time the fielded
// line-up changes, with the server's time.

export interface LineupSnapshot {
  formation: FormationId
  /** The five slots, in the formation's order; null for an empty one. */
  players: Array<Fielded | null>
  /** Who is in each slot, for a match report. */
  names: Array<string | null>
  /** Team power from finished album teams, as a fraction. */
  bonus: number
}

/** A snapshot with when it was taken: the server's time. */
export interface DatedSnapshot extends LineupSnapshot {
  at: number
}

/** The club's line-up now, as a snapshot. */
export function takeSnapshot(state: Pick<ClubState, 'formation' | 'lineup' | 'album'>, cards: readonly OwnedCard[], players: PlayerLookup, config: GameConfig): LineupSnapshot {
  const lineup = lineupForMatch(state, cards, players, config)
  return {
    formation: lineup.formation,
    players: lineup.players.map(player => (player ? { ...player } : null)),
    names: [...(lineup.names ?? lineup.players.map(() => null))],
    bonus: lineup.bonus ?? 0,
  }
}

function samePlayer(a: Fielded | null, b: Fielded | null) {
  return (a === null || b === null)
    ? a === b
    : a.position === b.position && (a.altPosition ?? null) === (b.altPosition ?? null) && a.nation === b.nation && a.rating === b.rating && (a.team ?? null) === (b.team ?? null)
}

/**
 * Whether two snapshots field the same side: the same formation, players, ratings and bonus. Names do not count.
 * Field by field, since a stored copy (Postgres `jsonb`) keeps its keys in an order of its own.
 */
export function sameSnapshot(a: LineupSnapshot | null | undefined, b: LineupSnapshot | null | undefined): boolean {
  if (!a || !b)
    return a === b
  return a.formation === b.formation && a.bonus === b.bonus && a.players.length === b.players.length && a.players.every((player, slot) => samePlayer(player ?? null, b.players[slot] ?? null))
}

/**
 * A short key for a snapshot: equal exactly when `sameSnapshot` says two are the same. The api keeps it on the club,
 * so a save knows whether the fielded side changed without reading the newest snapshot back.
 */
export function snapshotKey(snapshot: LineupSnapshot): string {
  const slot = (player: Fielded | null) => (player ? [player.position, player.altPosition ?? '', player.nation, player.rating, player.team ?? ''].join(',') : '-')
  return [snapshot.formation, snapshot.bonus, ...snapshot.players.map(player => slot(player ?? null))].join('|')
}

/** The snapshot in force at `at`: the last one taken at or before it. Null when there is none yet. */
export function snapshotAt<T extends { at: number }>(snapshots: readonly T[], at: number): T | null {
  let found: T | null = null
  for (const snapshot of snapshots) {
    if (snapshot.at <= at && (!found || snapshot.at >= found.at))
      found = snapshot
  }
  return found
}

/** A snapshot's line-up score, chemistry and album included: what the crew games rate a player at. */
export function snapshotScore(snapshot: LineupSnapshot, config: Pick<GameConfig, 'chemistry' | 'skills'>): number {
  return scoreLineup(snapshot.formation, snapshot.players, config, snapshot.bonus).exact
}

/** A snapshot as one side of a match. `big` for a cup or crew game, where Big game counts. */
export function snapshotSide(snapshot: LineupSnapshot, config: Pick<GameConfig, 'chemistry' | 'skills'>, options: ScoreOptions = {}) {
  const score = scoreLineup(snapshot.formation, snapshot.players, config, snapshot.bonus, options)
  return {
    formation: snapshot.formation,
    att: score.att,
    def: score.def,
    xgFor: score.xgFor,
    xgAgainst: score.xgAgainst,
    roles: FORMATIONS[snapshot.formation].roles as readonly Position[],
    slots: score.slots.map(slot => ({ role: slot.role, score: slot.score })),
  }
}

/**
 * Plays two snapshots against each other, from the first one's side. The same seed always gives the same match.
 * `big` for a cup or crew game: each side's Big game counts.
 */
export function playSnapshots(home: LineupSnapshot, away: LineupSnapshot, seed: string, config: GameConfig, options: ScoreOptions = {}): MatchOutcome {
  const ours = snapshotSide(home, config, options)
  const theirs = snapshotSide(away, config, options)
  return playMatch({ ...ours, opponent: theirs, seed }, config)
}

/**
 * A side of five equally rated players, all in position, from five places (so no chemistry): a house crew member or
 * the Super Computer. Its line-up score is its rating.
 */
export function evenSnapshot(formation: FormationId, rating: number, names: Array<string | null> = [null, null, null, null, null]): LineupSnapshot {
  return {
    formation,
    players: FORMATIONS[formation].roles.map((role, index) => ({ position: role, rating, nation: index })),
    names,
    bonus: 0,
  }
}
