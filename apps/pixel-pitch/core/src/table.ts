import type { GameConfig } from './config'
import type { Side } from './match'
import { createRng, hashSeed, poisson } from '@ld/utils/random/rng'
import { matchExpectation } from './match'

/** One side's record in the current league: results, and goals for and against. */
export interface SideRecord {
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
}

/**
 * The league table as it stands, stored with the club: the club's own record and each rival's (in the order of
 * `generateRivals`). Every match the club plays is a round: it plays one rival and the other rivals play each other,
 * so all six have always played the same number. It starts again on promotion.
 */
export interface LeagueTable {
  club: SideRecord
  rivals: SideRecord[]
}

export const emptyRecord = (): SideRecord => ({ won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0 })
export const emptyTable = (rivals: number): LeagueTable => ({ club: emptyRecord(), rivals: Array.from({ length: rivals }, emptyRecord) })

/** A record with one more result in it. */
export function addResult(record: SideRecord, goalsFor: number, goalsAgainst: number): SideRecord {
  return {
    won: record.won + (goalsFor > goalsAgainst ? 1 : 0),
    drawn: record.drawn + (goalsFor === goalsAgainst ? 1 : 0),
    lost: record.lost + (goalsFor < goalsAgainst ? 1 : 0),
    goalsFor: record.goalsFor + goalsFor,
    goalsAgainst: record.goalsAgainst + goalsAgainst,
  }
}

/** A record with one result taken out, to put a changed one in (a Big Chance moves a past result). */
export function removeResult(record: SideRecord, goalsFor: number, goalsAgainst: number): SideRecord {
  return {
    won: record.won - (goalsFor > goalsAgainst ? 1 : 0),
    drawn: record.drawn - (goalsFor === goalsAgainst ? 1 : 0),
    lost: record.lost - (goalsFor < goalsAgainst ? 1 : 0),
    goalsFor: record.goalsFor - goalsFor,
    goalsAgainst: record.goalsAgainst - goalsAgainst,
  }
}

export const playedOf = (record: SideRecord) => record.won + record.drawn + record.lost
export const pointsOf = (record: SideRecord, config: GameConfig) => record.won * config.league.winPoints + record.drawn * config.league.drawPoints + record.lost * config.league.lossPoints

/** A score between two sides, from the same expected-goals maths as a real match, drawn from the seed. */
export function sampleScore(home: Side, away: Side, seed: string | number, config: GameConfig): [number, number] {
  const expectation = matchExpectation(home, away, config)
  const rng = createRng(seed)
  return [poisson(rng, expectation.for), poisson(rng, expectation.against)]
}

/**
 * Who plays whom among the rivals the club is not playing this round. They are paired off in turn, the pairs
 * moving on each round so everyone meets everyone.
 */
export function pairings(others: readonly number[], round: number): Array<[number, number]> {
  const shift = round % Math.max(1, others.length)
  const order = [...others.slice(shift), ...others.slice(0, shift)]
  const pairs: Array<[number, number]> = []
  for (let at = 0; at + 1 < order.length; at += 2)
    pairs.push([order[at], order[at + 1]])
  return pairs
}

/**
 * One round of the league: the club's result against `rival` (and the mirror of it in the rival's row), and the
 * other rivals' matches against each other, each a seeded score so every device and the server agree.
 */
export function playRound(table: LeagueTable, input: { rival: number, goalsFor: number, goalsAgainst: number, sides: readonly Side[], seed: ReadonlyArray<string | number>, round: number, config: GameConfig }): LeagueTable {
  const { rival, goalsFor, goalsAgainst, sides, seed, round, config } = input
  const rivals = [...table.rivals]
  rivals[rival] = addResult(rivals[rival], goalsAgainst, goalsFor)
  const others = rivals.map((_, index) => index).filter(index => index !== rival)
  for (const [home, away] of pairings(others, round)) {
    const [a, b] = sampleScore(sides[home], sides[away], hashSeed(...seed, 'round', round, home, away), config)
    rivals[home] = addResult(rivals[home], a, b)
    rivals[away] = addResult(rivals[away], b, a)
  }
  return { club: addResult(table.club, goalsFor, goalsAgainst), rivals }
}

/**
 * Changes one of the club's results already in the table (a Big Chance scored later): the old score comes out of
 * the club's and the rival's rows, the new one goes in.
 */
export function amendResult(table: LeagueTable, rival: number, before: [number, number], after: [number, number]): LeagueTable {
  const rivals = [...table.rivals]
  if (rivals[rival])
    rivals[rival] = addResult(removeResult(rivals[rival], before[1], before[0]), after[1], after[0])
  return { club: addResult(removeResult(table.club, before[0], before[1]), after[0], after[1]), rivals }
}

export interface TableRow extends SideRecord {
  name: string
  /** The player's own club. */
  isClub: boolean
  /** The rival's place in `generateRivals`, or -1 for the club. */
  index: number
  played: number
  points: number
}

/** Points first, then goal difference, then goals scored; the player's club before a rival when all are level. */
export function compareRows(a: TableRow, b: TableRow) {
  return b.points - a.points
    || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst)
    || b.goalsFor - a.goalsFor
    || Number(b.isClub) - Number(a.isClub)
    || a.name.localeCompare(b.name)
}

/**
 * The table in order. The club's points are its league points (`league.points`, which is what promotion reads), so
 * the table and the promotion bar always agree.
 */
export function tableRows(table: LeagueTable, input: { clubName: string, clubPoints: number, rivalNames: readonly string[], config: GameConfig }): TableRow[] {
  const { clubName, clubPoints, rivalNames, config } = input
  const club: TableRow = { name: clubName, isClub: true, index: -1, ...table.club, played: playedOf(table.club), points: clubPoints }
  const rivals = rivalNames.map((name, index): TableRow => {
    const record = table.rivals[index] ?? emptyRecord()
    return { name, isClub: false, index, ...record, played: playedOf(record), points: pointsOf(record, config) }
  })
  return [club, ...rivals].sort(compareRows)
}

/** Whether the club is top of the table: ahead of, or level on every count with, every rival. */
export function isTop(table: LeagueTable, clubPoints: number, config: GameConfig): boolean {
  const rows = tableRows(table, { clubName: '', clubPoints, rivalNames: table.rivals.map((_, index) => `${index}`), config })
  return rows[0].isClub
}
