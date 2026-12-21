import type { Pool } from './pool'
import { BOSSES, bossesOf } from './bosses'
import { LIST_PAGES, seasonPage } from './pages'

// The questions, each a small function over the facts, so its answer list is complete and exact. Grands Prix only:
// the Indianapolis 500 rounds of 1950 to 1960 are left out of every count made from the season pages.

export interface QuestionDef {
  id: string
  prompt: string
  topic: string
  answerType: 'driver' | 'boss' | 'team' | 'circuit'
  difficulty: 'easy' | 'medium' | 'hard'
  answers: (pool: Pool) => Iterable<string>
  /** Wikipedia page titles the answers come from. `SEASONS` stands for every season page. */
  sources: string[]
  notes: string
}

export const SEASONS = 'every season page'
const L = LIST_PAGES
function uniq<T>(items: Iterable<T>): T[] {
  return [...new Set(items)]
}

function gpWinners(pool: Pool, where: (race: Pool['races'][number]) => boolean = () => true): string[] {
  return uniq(pool.races.filter(where).flatMap(race => race.winners))
}
function winCount(pool: Pool): Map<string, number> {
  const wins = new Map<string, number>()
  for (const race of pool.races) {
    for (const winner of race.winners)
      wins.set(winner, (wins.get(winner) ?? 0) + 1)
  }
  return wins
}
const winnersFor = (team: string) => (pool: Pool) => gpWinners(pool, race => race.team === pool.id('team', team))
const winnersOf = (grandPrix: string) => (pool: Pool) => gpWinners(pool, race => race.grandPrix === grandPrix)
const hostsOf = (grandPrix: string) => (pool: Pool) => uniq(pool.races.filter(race => race.grandPrix === grandPrix).map(race => race.circuit))
const winnersFrom = (nationality: string) => (pool: Pool) => gpWinners(pool).filter(id => pool.drivers.get(id)?.nationality === nationality)
function champions(pool: Pool, where: (c: Pool['driverChampions'][number]) => boolean = () => true): string[] {
  return uniq(pool.driverChampions.filter(where).map(c => c.driver))
}
function lastSeason(seasons: string): number {
  return Math.max(...(seasons.match(/\d{4}/g) ?? ['0']).map(Number))
}

export const QUESTIONS: QuestionDef[] = [
  // Champions
  { id: 'world-champion', prompt: 'Name a Formula One World Drivers\' Champion', topic: 'champions', answerType: 'driver', difficulty: 'easy', answers: pool => champions(pool), sources: [L.driversChampions], notes: 'Every World Drivers\' Champion, 1950 to 2026.' },
  { id: 'multiple-champion', prompt: 'Name a driver who won the Drivers\' Championship more than once', topic: 'champions', answerType: 'driver', difficulty: 'medium', answers: pool => champions(pool).filter(id => pool.driverChampions.filter(c => c.driver === id).length > 1), sources: [L.driversChampions], notes: 'Two titles or more.' },
  { id: 'ferrari-champion', prompt: 'Name a driver who won the Drivers\' Championship with Ferrari', topic: 'champions', answerType: 'driver', difficulty: 'medium', answers: pool => champions(pool, c => c.team === pool.id('team', 'Ferrari')), sources: [L.driversChampions], notes: 'Champions in a Ferrari, as the champions list records the constructor.' },
  { id: 'champion-1980s', prompt: 'Name a driver who won the Drivers\' Championship in the 1980s', topic: 'turbo-and-v10', answerType: 'driver', difficulty: 'medium', answers: pool => champions(pool, c => c.year >= 1980 && c.year <= 1989), sources: [L.driversChampions], notes: 'Champions of 1980 to 1989.' },
  { id: 'champion-since-2006', prompt: 'Name a driver who won the Drivers\' Championship from 2006 on', topic: 'modern', answerType: 'driver', difficulty: 'easy', answers: pool => champions(pool, c => c.year >= 2006), sources: [L.driversChampions], notes: 'Champions of 2006 to 2026.' },
  { id: 'constructors-champion', prompt: 'Name a team that won the Constructors\' Championship', topic: 'teams', answerType: 'team', difficulty: 'easy', answers: pool => uniq(pool.teamChampions.map(c => c.team)), sources: [L.constructorsChampions], notes: 'Every Constructors\' Champion since the title began in 1958. Teams as the results name them: Benetton and Renault are separate answers.' },
  {
    id: 'boss-constructors-title',
    prompt: 'Name a team boss whose team won the Constructors\' Championship with them in charge, 1990 on',
    topic: 'team-bosses',
    answerType: 'boss',
    difficulty: 'medium',
    answers: pool => uniq(pool.teamChampions.filter(c => c.year >= 1990).flatMap((c) => {
      const bosses = bossesOf(pool.entity(c.team).name, c.year)
      if (bosses.length === 0)
        throw new Error(`no boss listed for ${pool.entity(c.team).name} in ${c.year}: add one to generator/bosses.ts`)
      return bosses.map(boss => pool.id('boss', boss.name))
    })),
    sources: [L.constructorsChampions],
    notes: 'The champion team\'s boss each season from 1990, from the hand-kept list in generator/bosses.ts. Check before launch.',
  },
  {
    id: 'founder-winner',
    prompt: 'Name a team boss who founded a team that won a Grand Prix',
    topic: 'team-bosses',
    answerType: 'boss',
    difficulty: 'hard',
    answers: (pool) => {
      const winning = new Set(pool.races.map(race => pool.entity(race.team).name))
      return BOSSES.filter(boss => boss.founded && winning.has(boss.founded)).map(boss => pool.id('boss', boss.name))
    },
    sources: [SEASONS],
    notes: 'Founders in the hand-kept list (generator/bosses.ts) whose team won a Grand Prix under its own name. Drivers who founded teams (Brabham, McLaren, Surtees) are drivers here, not bosses. Check before launch.',
  },
  // Race winners
  { id: 'british-winner', prompt: 'Name a British driver who won a Grand Prix', topic: 'british', answerType: 'driver', difficulty: 'easy', answers: winnersFrom('United Kingdom'), sources: [SEASONS, L.drivers], notes: 'Nationality as the drivers list gives it.' },
  { id: 'twenty-wins', prompt: 'Name a driver with 20 or more Grand Prix wins', topic: 'race-winners', answerType: 'driver', difficulty: 'medium', answers: pool => [...winCount(pool)].filter(([, n]) => n >= 20).map(([id]) => id), sources: [SEASONS], notes: 'Counted from every season\'s results; a shared drive counts for each driver.' },
  { id: 'one-win', prompt: 'Name a driver who won exactly one Grand Prix', topic: 'cult-heroes', answerType: 'driver', difficulty: 'hard', answers: pool => [...winCount(pool)].filter(([, n]) => n === 1).map(([id]) => id), sources: [SEASONS], notes: 'One Grand Prix win; Indianapolis 500 wins do not count.' },
  { id: 'thirty-poles', prompt: 'Name a driver with 30 or more pole positions', topic: 'race-winners', answerType: 'driver', difficulty: 'medium', answers: pool => [...pool.drivers].filter(([, row]) => row.poles >= 30).map(([id]) => id), sources: [L.drivers], notes: 'Poles as the drivers list counts them.' },
  { id: 'three-hundred-starts', prompt: 'Name a driver who started 300 or more Grands Prix', topic: 'modern', answerType: 'driver', difficulty: 'hard', answers: pool => [...pool.drivers].filter(([, row]) => row.starts >= 300).map(([id]) => id), sources: [L.drivers], notes: 'Starts as the drivers list counts them. Changes during a season.' },
  { id: 'italian-winner', prompt: 'Name an Italian driver who won a Grand Prix', topic: 'race-winners', answerType: 'driver', difficulty: 'medium', answers: winnersFrom('Italy'), sources: [SEASONS, L.drivers], notes: 'Nationality as the drivers list gives it.' },
  { id: 'french-winner', prompt: 'Name a French driver who won a Grand Prix', topic: 'race-winners', answerType: 'driver', difficulty: 'medium', answers: winnersFrom('France'), sources: [SEASONS, L.drivers], notes: 'Nationality as the drivers list gives it.' },
  { id: 'brazilian-winner', prompt: 'Name a Brazilian driver who won a Grand Prix', topic: 'race-winners', answerType: 'driver', difficulty: 'easy', answers: winnersFrom('Brazil'), sources: [SEASONS, L.drivers], notes: 'Nationality as the drivers list gives it.' },
  { id: 'williams-winner', prompt: 'Name a driver who won a Grand Prix for Williams', topic: 'race-winners', answerType: 'driver', difficulty: 'medium', answers: winnersFor('Williams'), sources: [SEASONS], notes: 'Wins in a Williams chassis.' },
  { id: 'mclaren-winner', prompt: 'Name a driver who won a Grand Prix for McLaren', topic: 'race-winners', answerType: 'driver', difficulty: 'medium', answers: winnersFor('McLaren'), sources: [SEASONS], notes: 'Wins in a McLaren chassis.' },
  { id: 'ferrari-winner', prompt: 'Name a driver who won a Grand Prix for Ferrari', topic: 'race-winners', answerType: 'driver', difficulty: 'medium', answers: winnersFor('Ferrari'), sources: [SEASONS], notes: 'Wins in a Ferrari.' },
  { id: 'red-bull-winner', prompt: 'Name a driver who won a Grand Prix for Red Bull', topic: 'modern', answerType: 'driver', difficulty: 'easy', answers: winnersFor('Red Bull'), sources: [SEASONS], notes: 'Wins for Red Bull Racing. Toro Rosso, AlphaTauri and Racing Bulls are other teams.' },
  { id: 'lotus-winner', prompt: 'Name a driver who won a Grand Prix for Lotus', topic: 'golden-era', answerType: 'driver', difficulty: 'hard', answers: winnersFor('Lotus'), sources: [SEASONS], notes: 'Team Lotus (1958–1994) and Lotus F1 (2012–2015), as one answer "Lotus".' },
  { id: 'monaco-winner', prompt: 'Name a driver who won the Monaco Grand Prix', topic: 'race-winners', answerType: 'driver', difficulty: 'medium', answers: winnersOf('Monaco Grand Prix'), sources: [SEASONS], notes: 'World Championship rounds only.' },
  { id: 'british-gp-winner', prompt: 'Name a driver who won the British Grand Prix', topic: 'british', answerType: 'driver', difficulty: 'medium', answers: winnersOf('British Grand Prix'), sources: [SEASONS], notes: 'World Championship rounds only.' },
  { id: 'italian-gp-winner', prompt: 'Name a driver who won the Italian Grand Prix', topic: 'race-winners', answerType: 'driver', difficulty: 'hard', answers: winnersOf('Italian Grand Prix'), sources: [SEASONS], notes: 'World Championship rounds only.' },
  { id: 'winner-2010s', prompt: 'Name a driver who won a Grand Prix in the 2010s', topic: 'modern', answerType: 'driver', difficulty: 'medium', answers: pool => gpWinners(pool, race => race.year >= 2010 && race.year <= 2019), sources: [SEASONS], notes: 'Wins from 2010 to 2019.' },
  { id: 'winner-1950s', prompt: 'Name a driver who won a Grand Prix in the 1950s', topic: 'golden-era', answerType: 'driver', difficulty: 'hard', answers: pool => gpWinners(pool, race => race.year <= 1959), sources: [SEASONS], notes: 'Wins from 1950 to 1959, not counting the Indianapolis 500.' },
  {
    id: 'podium-no-win',
    prompt: 'Name a driver who finished on the podium but never won a Grand Prix',
    topic: 'cult-heroes',
    answerType: 'driver',
    difficulty: 'hard',
    answers: (pool) => {
      const winners = new Set(gpWinners(pool))
      return [...pool.drivers].filter(([id, row]) => row.podiums > 0 && !winners.has(id) && lastSeason(row.seasons) > 1960).map(([id]) => id)
    },
    sources: [L.drivers, SEASONS],
    notes: 'Podiums as the drivers list counts them. Drivers who raced only up to 1960 are left out, since the list counts their Indianapolis 500 podiums.',
  },
  {
    id: 'hamilton-team-mate',
    prompt: 'Name a driver who was Lewis Hamilton\'s team-mate',
    topic: 'modern',
    answerType: 'driver',
    difficulty: 'medium',
    answers: (pool) => {
      const lewis = pool.id('driver', 'Lewis Hamilton')
      const seats = new Set(pool.entries.filter(e => e.driver === lewis).map(e => `${e.year}:${e.team}`))
      return uniq(pool.entries.filter(e => e.driver !== lewis && seats.has(`${e.year}:${e.team}`)).map(e => e.driver))
    },
    sources: [SEASONS],
    notes: 'Anyone entered by the same team in the same season, from each season\'s "Teams and drivers" table.',
  },
  // Teams
  { id: 'gp-winning-team', prompt: 'Name a team that won a Grand Prix', topic: 'teams', answerType: 'team', difficulty: 'easy', answers: pool => uniq(pool.races.map(race => race.team)), sources: [SEASONS], notes: 'Chassis constructors. Toleman, Benetton, Renault and Alpine are separate answers.' },
  { id: 'winning-team-1990s', prompt: 'Name a team that won a Grand Prix in the 1990s', topic: 'turbo-and-v10', answerType: 'team', difficulty: 'medium', answers: pool => uniq(pool.races.filter(race => race.year >= 1990 && race.year <= 1999).map(race => race.team)), sources: [SEASONS], notes: 'Wins from 1990 to 1999.' },
  { id: 'grid-2026', prompt: 'Name a team on the 2026 grid', topic: 'modern', answerType: 'team', difficulty: 'easy', answers: pool => [...pool.teams].filter(([, team]) => team.current).map(([id]) => id), sources: [L.constructors], notes: 'The 2026 constructors.' },
  {
    id: 'team-podium-no-win',
    prompt: 'Name a team that finished on the podium but never won a Grand Prix',
    topic: 'cult-heroes',
    answerType: 'team',
    difficulty: 'hard',
    answers: (pool) => {
      const winners = new Set(pool.races.map(race => race.team))
      return [...pool.teams].filter(([id, team]) => team.podiums > 0 && !winners.has(id) && team.lastSeason > 1960).map(([id]) => id)
    },
    sources: [L.constructors, SEASONS],
    notes: 'Podiums as the constructors list counts them. Teams that raced only up to 1960 are left out (Indianapolis 500 podiums).',
  },
  // Circuits
  { id: 'british-gp-circuit', prompt: 'Name a circuit that has hosted the British Grand Prix', topic: 'british', answerType: 'circuit', difficulty: 'medium', answers: hostsOf('British Grand Prix'), sources: [SEASONS], notes: 'World Championship British Grands Prix.' },
  { id: 'calendar-2026', prompt: 'Name a circuit on the 2026 calendar', topic: 'circuits', answerType: 'circuit', difficulty: 'easy', answers: pool => uniq(pool.races.filter(race => race.year === 2026).map(race => race.circuit)), sources: [seasonPage(2026)], notes: 'The circuits of the 2026 season.' },
  { id: 'german-gp-circuit', prompt: 'Name a circuit that has hosted the German Grand Prix', topic: 'circuits', answerType: 'circuit', difficulty: 'hard', answers: hostsOf('German Grand Prix'), sources: [SEASONS], notes: 'World Championship German Grands Prix.' },
  { id: 'usa-circuit', prompt: 'Name a circuit in the United States that has hosted a Grand Prix', topic: 'circuits', answerType: 'circuit', difficulty: 'hard', answers: pool => [...pool.circuits].filter(([, row]) => row.country === 'United States' && !/^Indianapolis 500$/.test(row.grandsPrix.join(','))).map(([id]) => id), sources: [L.circuits], notes: 'Any World Championship Grand Prix in the United States. Indianapolis counts for its United States Grands Prix.' },
  { id: 'thirty-gps-circuit', prompt: 'Name a circuit that has hosted 30 or more World Championship races', topic: 'circuits', answerType: 'circuit', difficulty: 'medium', answers: pool => [...pool.circuits].filter(([, row]) => row.held >= 30).map(([id]) => id), sources: [L.circuits], notes: 'As the circuits list counts them.' },
  { id: 'street-circuit', prompt: 'Name a street circuit that has hosted a Grand Prix', topic: 'circuits', answerType: 'circuit', difficulty: 'medium', answers: pool => [...pool.circuits].filter(([, row]) => /street/i.test(row.type)).map(([id]) => id), sources: [L.circuits], notes: 'Circuits the circuits list calls street circuits.' },
  { id: 'spain-circuit', prompt: 'Name a circuit in Spain that has hosted a Grand Prix', topic: 'circuits', answerType: 'circuit', difficulty: 'hard', answers: pool => [...pool.circuits].filter(([, row]) => row.country === 'Spain').map(([id]) => id), sources: [L.circuits], notes: 'Any World Championship Grand Prix, Spanish or European, at a circuit in Spain.' },
  // Modern
  { id: 'driver-2026', prompt: 'Name a driver who raced in 2026', topic: 'modern', answerType: 'driver', difficulty: 'easy', answers: pool => uniq(pool.entries.filter(e => e.year === 2026).map(e => e.driver)), sources: [seasonPage(2026)], notes: 'Everyone in the 2026 "Teams and drivers" table, stand-ins included.' },
]

/** Eight matchdays of five, each mixing kinds and difficulty. */
export const MATCHDAYS: string[][] = [
  ['world-champion', 'british-winner', 'gp-winning-team', 'british-gp-circuit', 'one-win'],
  ['constructors-champion', 'monaco-winner', 'calendar-2026', 'boss-constructors-title', 'lotus-winner'],
  ['champion-since-2006', 'williams-winner', 'grid-2026', 'street-circuit', 'podium-no-win'],
  ['driver-2026', 'ferrari-champion', 'italian-winner', 'german-gp-circuit', 'founder-winner'],
  ['red-bull-winner', 'multiple-champion', 'winning-team-1990s', 'thirty-gps-circuit', 'winner-1950s'],
  ['brazilian-winner', 'mclaren-winner', 'hamilton-team-mate', 'usa-circuit', 'winner-2010s'],
  ['ferrari-winner', 'champion-1980s', 'british-gp-winner', 'spain-circuit', 'three-hundred-starts'],
  ['twenty-wins', 'french-winner', 'team-podium-no-win', 'thirty-poles', 'italian-gp-winner'],
]
