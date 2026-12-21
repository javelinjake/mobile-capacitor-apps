import type { HtmlCell as Cell, HtmlTable as Table } from '@ld/ingest/wikipedia/html'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { body, column, readTables } from '@ld/ingest/wikipedia/html'
import { cached } from './cache'
import { FIRST_SEASON, LAST_SEASON, LIST_PAGES, seasonPage } from './pages'

// Turns the fetched Wikipedia pages into plain records: `generator/facts.json`, committed so the seed builds offline
// and a diff shows what a fresh fetch changed. A table that does not parse stops the run and names the page.
//
//   pnpm --filter @ld/undisclosed-fee-motorsport-content facts

/** A linked name: the article it points to and the words shown ("Lewis Hamilton"). */
export interface Ref {
  article: string
  name: string
}

export interface Race {
  year: number
  round: number
  grandPrix: string
  circuit: Ref
  pole: Ref[]
  winners: Ref[]
  /** The chassis constructor of the winning car ("McLaren" for McLaren-Honda). */
  team: Ref
}

export interface DriverRow {
  driver: Ref
  nationality: string
  seasons: string
  /** Drivers' Championships, counted from the champions list. */
  titles: number
  starts: number
  poles: number
  wins: number
  podiums: number
}

export interface TeamRow {
  team: Ref
  seasons: string
  wins: number
  podiums: number
  titles: number
  current: boolean
}

export interface CircuitRow {
  circuit: Ref
  type: string
  location: string
  country: string
  grandsPrix: string[]
  held: number
}

export interface Facts {
  sources: { title: string, revid: number, fetchedOn: string }[]
  races: Race[]
  /** Every driver and chassis constructor entered for a season, from its "Teams and drivers" table. */
  entries: { year: number, driver: Ref, team: Ref }[]
  drivers: DriverRow[]
  teams: TeamRow[]
  circuits: CircuitRow[]
  driverChampions: { year: number, driver: Ref, team: Ref }[]
  teamChampions: { year: number, team: Ref }[]
}

const sources: Facts['sources'] = []

function page(title: string): Table[] {
  const found = cached(title)
  if (!found)
    throw new Error(`${title} has not been fetched: run fetch:pages`)
  sources.push({ title: found.title, revid: found.revid, fetchedOn: found.fetchedOn })
  return readTables(found.html)
}

function fail(where: string, what: string): never {
  throw new Error(`${where}: ${what}. The table has changed shape; fix the parser in generator/facts.ts.`)
}

/** The first table with a column for every pattern, and those columns' indexes. */
function find(where: string, tables: Table[], patterns: RegExp[], skip = 0): { table: Table, at: number[] } {
  const matching = tables.filter(t => patterns.every(p => column(t, p) >= 0))
  const table = matching[skip] ?? fail(where, `no table with columns ${patterns.join(', ')}`)
  return { table, at: patterns.map(p => column(table, p)) }
}

const GRAND_PRIX = /^(?:Grand Prix|Race)$/

/** The first whole number in a cell: "7 (2008, 2014, …)" is 7, "1,034" is 1034. */
const number = (cell: Cell | undefined) => Number.parseInt((cell?.text ?? '').replace(/(\d),(\d{3})/g, '$1$2').match(/\d+/)?.[0] ?? '0', 10)
const unmark = (text: string) => text.replace(/[*†‡§¶#^~]+/g, '').replace(/\s+\(.*?\)$/, '').trim()

function ref(cell: Cell | undefined): Ref | null {
  const main = cell?.anchors.find(a => a.title === cell.article) ?? cell?.anchors[0]
  return main ? { article: main.title, name: unmark(main.text) } : null
}

/** Every person a cell names, in order ("Fangio / Musso" for a shared drive). Flags and footnotes are skipped. */
function refs(cell: Cell | undefined): Ref[] {
  return (cell?.anchors ?? [])
    .filter(a => !/^(?:Flag of|\d{4} )/.test(a.title) && a.text.length > 2)
    .map(a => ({ article: a.title, name: unmark(a.text) }))
}

/** The chassis constructor of "Cooper-Climax" or "Red Bull Racing-Honda RBPT": the cell's first link. */
function chassis(cell: Cell | undefined): Ref | null {
  const first = cell?.anchors[0]
  return first ? { article: first.title, name: unmark(first.text) } : null
}

function season(year: number): { races: Race[], entries: Facts['entries'] } {
  const title = seasonPage(year)
  const tables = page(title)
  // Races are matched by the Grand Prix they link to: the visible name can carry a footnote ("Monaco Grand Prix1").
  const calendar = find(title, tables, [GRAND_PRIX, /^Circuit/])
  const circuitOf = new Map<string, Ref>()
  for (const row of body(calendar.table)) {
    // "Silverstone Circuit, Silverstone": the circuit is the first link, the town after it.
    const circuit = chassis(row[calendar.at[1]!])
    const race = row[calendar.at[0]!]!.article
    if (circuit && race)
      circuitOf.set(race, circuit)
  }
  const results = find(title, tables, [GRAND_PRIX, /^Pole/i, /^Winning driver/i, /^(?:Winning )?constructor/i])
  const [gp, pole, winner, team] = results.at as [number, number, number, number]
  const races: Race[] = []
  body(results.table).forEach((row, i) => {
    // A note or source line spans the whole table: one cell repeated into every column.
    if (row.every(cell => cell === row[0]))
      return
    const grandPrix = row[gp]!.article ?? fail(title, `no link in round ${i + 1}`)
    if (/Indianapolis/i.test(grandPrix))
      return
    const winners = refs(row[winner])
    const builder = chassis(row[team])
    // The current season's races still to run have a row with no results yet.
    if (year === LAST_SEASON && winners.length === 0 && !builder && refs(row[pole]).length === 0)
      return
    const circuit = circuitOf.get(grandPrix) ?? fail(title, `no circuit for ${grandPrix}`)
    if (winners.length === 0 || !builder)
      fail(title, `no winner or constructor for ${grandPrix}`)
    races.push({ year, round: i + 1, grandPrix, circuit, pole: refs(row[pole]), winners, team: builder })
  })
  if (races.length < 6)
    fail(title, `only ${races.length} Grands Prix`)
  // The first such table; a free practice table follows it. Since 2016 it has two header rows, "Race drivers" over
  // "No." and "Driver name", so the lower one is used where it exists.
  const teamsTable = find(title, tables, [/^Constructor/, /^(?:Race )?Drivers?$|^Driver name/i])
  const named = column(teamsTable.table, /^Driver name/i)
  if (named >= 0)
    teamsTable.at[1] = named
  const entries: Facts['entries'] = []
  for (const row of body(teamsTable.table)) {
    const builder = chassis(row[teamsTable.at[0]!])
    for (const driver of refs(row[teamsTable.at[1]!])) {
      if (builder)
        entries.push({ year, driver, team: builder })
    }
  }
  return { races, entries }
}

function drivers(): DriverRow[] {
  const title = LIST_PAGES.drivers
  const { table, at } = find(title, page(title), [/^Driver name/, /^Nationality/, /^Seasons/, /^Race starts/, /^Pole/, /^Race wins/, /^Podiums/])
  const [name, nation, seasons, starts, poles, wins, podiums] = at as number[]
  return body(table).flatMap((row) => {
    const driver = ref(row[name!])
    return driver
      ? [{ driver, nationality: row[nation!]!.text, seasons: row[seasons!]!.text, titles: 0, starts: number(row[starts!]), poles: number(row[poles!]), wins: number(row[wins!]), podiums: number(row[podiums!]) }]
      : []
  })
}

function teams(): TeamRow[] {
  const title = LIST_PAGES.constructors
  const tables = page(title)
  const read = (skip: number, current: boolean) => {
    const { table, at } = find(title, tables, [/^Constructor/, /^Seasons/, /^Wins/, /^Podiums/, /^WCC/], skip)
    const [name, seasons, wins, podiums, wcc] = at as number[]
    return body(table).flatMap((row) => {
      const team = ref(row[name!])
      return team ? [{ team, seasons: row[seasons!]!.text, wins: number(row[wins!]), podiums: number(row[podiums!]), titles: number(row[wcc!]), current }] : []
    })
  }
  return [...read(0, true), ...read(1, false)]
}

function circuits(): CircuitRow[] {
  const title = LIST_PAGES.circuits
  const { table, at } = find(title, page(title), [/^Circuit/, /^Type/, /^Location/, /^Country/, /^Grands Prix$/, /^Grands Prix held/])
  const [name, type, location, country, gps, held] = at as number[]
  return body(table).flatMap((row) => {
    const circuit = ref(row[name!])
    return circuit
      ? [{ circuit, type: row[type!]!.text, location: row[location!]!.text, country: row[country!]!.text, grandsPrix: refs(row[gps!]).map(r => r.name), held: number(row[held!]) }]
      : []
  })
}

function driverChampions(): Facts['driverChampions'] {
  const title = LIST_PAGES.driversChampions
  const { table, at } = find(title, page(title), [/^Season/, /^Driver/, /^Constructor/])
  return body(table).flatMap((row) => {
    const year = number(row[at[0]!])
    const driver = ref(row[at[1]!])
    const team = chassis(row[at[2]!])
    return year >= FIRST_SEASON && driver && team ? [{ year, driver, team }] : []
  })
}

function teamChampions(): Facts['teamChampions'] {
  const title = LIST_PAGES.constructorsChampions
  const { table, at } = find(title, page(title), [/^Season/, /^Constructor/])
  return body(table).flatMap((row) => {
    const year = number(row[at[0]!])
    const team = ref(row[at[1]!])
    return year >= FIRST_SEASON && team ? [{ year, team }] : []
  })
}

export function readFacts(): Facts {
  const races: Race[] = []
  const entries: Facts['entries'] = []
  for (let year = FIRST_SEASON; year <= LAST_SEASON; year++) {
    const one = season(year)
    races.push(...one.races)
    entries.push(...one.entries)
  }
  const champions = driverChampions()
  // The list's titles column runs years together once the markup is gone ("72008, 2014–2015"): count the champions
  // list's seasons instead (Fangio's 1954 title has two rows, Maserati and Mercedes).
  const listed = drivers().map(row => ({ ...row, titles: new Set(champions.filter(c => c.driver.article === row.driver.article).map(c => c.year)).size }))
  return { sources, races, entries, drivers: listed, teams: teams(), circuits: circuits(), driverChampions: champions, teamChampions: teamChampions() }
}

if (import.meta.main) {
  const facts = readFacts()
  // One record per line: small, and a fresh fetch's diff shows which races or rows changed.
  const lines = Object.entries(facts).map(([key, rows]) => `  "${key}": [\n${(rows as unknown[]).map(row => `    ${JSON.stringify(row)}`).join(',\n')}\n  ]`)
  writeFileSync(path.resolve(import.meta.dirname, 'facts.json'), `{\n${lines.join(',\n')}\n}\n`)
  console.log(`${facts.races.length} Grands Prix, ${facts.drivers.length} drivers, ${facts.teams.length} teams, ${facts.circuits.length} circuits`)
}
