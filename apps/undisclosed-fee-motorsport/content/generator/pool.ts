import type { CircuitRow, DriverRow, Facts, Ref } from './facts'
import type { Fame } from './fame'
import { BOSSES } from './bosses'

// One answer per real driver, team, circuit and boss, however many titles and names the tables use for it, with the
// facts the questions ask about keyed by those answers' ids.

export type Kind = 'driver' | 'boss' | 'team' | 'circuit'

export interface Entity {
  id: string
  kind: Kind
  name: string
  aliases: string[]
  article: string
  /** Wikipedia language editions with an article on it. */
  editions: number
}

export interface PoolRace {
  year: number
  grandPrix: string
  circuit: string
  winners: string[]
  pole: string[]
  team: string
}

/** How the results name a team, where its article title would be worse in a quiz. Checked against the 2026 grid. */
const TEAM_NAMES: Record<string, string> = {
  'Red Bull Racing': 'Red Bull',
}

/**
 * The name fans use for a circuit, by its name in the circuits list: said in story cards ("three of you said Monza")
 * and matched when typed. A circuit missing here is said by its whole name.
 */
export const CIRCUIT_ALIASES: Record<string, string> = {
  'Adelaide Street Circuit': 'Adelaide',
  'Ain-Diab Circuit': 'Ain-Diab',
  'Aintree Motor Racing Circuit': 'Aintree',
  'Albert Park Circuit': 'Albert Park',
  'Algarve International Circuit': 'Portimão',
  'Autódromo do Estoril': 'Estoril',
  'Autódromo Hermanos Rodríguez': 'Mexico City',
  'Autódromo Internacional Nelson Piquet': 'Jacarepaguá',
  'Autodromo Internazionale del Mugello': 'Mugello',
  'Autodromo Internazionale Enzo e Dino Ferrari': 'Imola',
  'Autodromo José Carlos Pace': 'Interlagos',
  'Autodromo Nazionale di Monza': 'Monza',
  'Autódromo Oscar y Juan Gálvez': 'Buenos Aires',
  'Bahrain International Circuit': 'Bahrain',
  'Baku City Circuit': 'Baku',
  'Brands Hatch Circuit': 'Brands Hatch',
  'Buddh International Circuit': 'Buddh',
  'Bugatti Circuit': 'Le Mans',
  'Caesars Palace Grand Prix Circuit': 'Caesars Palace',
  'Circuit Bremgarten': 'Bremgarten',
  'Circuit de Barcelona-Catalunya': 'Catalunya',
  'Circuit de Charade': 'Clermont-Ferrand',
  'Circuit de Monaco': 'Monaco',
  'Circuit de Nevers Magny-Cours': 'Magny-Cours',
  'Circuit de Pedralbes': 'Pedralbes',
  'Circuit de Reims-Gueux': 'Reims',
  'Circuit de Spa-Francorchamps': 'Spa',
  'Circuit Dijon-Prenois': 'Dijon',
  'Circuit Gilles Villeneuve': 'Montreal',
  'Circuit Mont-Tremblant': 'Mont-Tremblant',
  'Circuit of the Americas': 'COTA',
  'Circuit Paul Ricard': 'Paul Ricard',
  'Circuit Zandvoort': 'Zandvoort',
  'Circuit Zolder': 'Zolder',
  'Circuito da Boavista': 'Boavista',
  'Circuito de Monsanto': 'Monsanto',
  'Circuito Permanente de Jerez': 'Jerez',
  'Circuito Permanente del Jarama': 'Jarama',
  'Dallas Fair Park': 'Dallas',
  'Detroit Street Circuit': 'Detroit',
  'Donington Park': 'Donington',
  'Fuji Speedway': 'Fuji',
  'Hockenheimring': 'Hockenheim',
  'Indianapolis Motor Speedway': 'Indianapolis',
  'Istanbul Park': 'Istanbul',
  'Jeddah Corniche Circuit': 'Jeddah',
  'Korea International Circuit': 'Yeongam',
  'Kyalami Grand Prix Circuit': 'Kyalami',
  'Las Vegas Strip Circuit': 'Las Vegas',
  'Long Beach Street Circuit': 'Long Beach',
  'Lusail International Circuit': 'Lusail',
  'Marina Bay Street Circuit': 'Marina Bay',
  'Miami International Autodrome': 'Miami',
  'Montjuïc Circuit': 'Montjuïc',
  'Mosport Park': 'Mosport',
  'Phoenix Street Circuit': 'Phoenix',
  'Prince George Circuit': 'East London',
  'Riverside International Raceway': 'Riverside',
  'Rouen-Les-Essarts': 'Rouen',
  'Scandinavian Raceway': 'Anderstorp',
  'Sebring Raceway': 'Sebring',
  'Sepang International Circuit': 'Sepang',
  'Shanghai International Circuit': 'Shanghai',
  'Silverstone Circuit': 'Silverstone',
  'Sochi Autodrom': 'Sochi',
  'Suzuka International Racing Course': 'Suzuka',
  'TI Circuit Aida': 'Aida',
  'Valencia Street Circuit': 'Valencia',
  'Watkins Glen International': 'Watkins Glen',
  'Yas Marina Circuit': 'Yas Marina',
  'Zeltweg Airfield': 'Zeltweg',
}

export function slug(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export class Pool {
  readonly entities = new Map<string, Entity>()
  readonly drivers = new Map<string, DriverRow>()
  readonly circuits = new Map<string, CircuitRow>()
  readonly teams = new Map<string, { current: boolean, podiums: number, lastSeason: number }>()
  races: PoolRace[] = []
  entries: { year: number, driver: string, team: string }[] = []
  driverChampions: { year: number, driver: string, team: string }[] = []
  teamChampions: { year: number, team: string }[] = []
  readonly warnings: string[] = []
  private readonly byArticle = new Map<string, string>()
  private readonly byName = new Map<string, string>()

  constructor(private readonly facts: Facts, private readonly fame: Fame) {
    this.build()
  }

  private canon(article: string): string {
    return this.fame[article]?.[0] ?? article
  }

  private key(kind: Kind, text: string) {
    return `${kind}:${text.toLowerCase()}`
  }

  private add(kind: Kind, ref: Ref): Entity {
    const article = this.canon(ref.article)
    const base = kind === 'driver' ? slug(ref.name) : `${kind}-${slug(ref.name)}`
    let id = base
    for (let n = 2; this.entities.has(id); n++)
      id = `${base}-${n}`
    const entity: Entity = { id, kind, name: ref.name, aliases: [], article, editions: this.fame[ref.article]?.[1] ?? 0 }
    this.entities.set(id, entity)
    this.byArticle.set(this.key(kind, article), id)
    if (!this.byName.has(this.key(kind, ref.name)))
      this.byName.set(this.key(kind, ref.name), id)
    return entity
  }

  /** The answer a linked name points to: by article, then by name, else a new one (with a warning, unless `quiet`). */
  private resolve(kind: Kind, ref: Ref, quiet = false): string {
    const found = this.byArticle.get(this.key(kind, this.canon(ref.article))) ?? this.byName.get(this.key(kind, ref.name))
    if (found) {
      this.byArticle.set(this.key(kind, this.canon(ref.article)), found)
      return found
    }
    if (!quiet)
      this.warnings.push(`${kind} ${ref.name} (${ref.article}) is not in its list page; added`)
    return this.add(kind, ref).id
  }

  private team(ref: Ref): string {
    return this.resolve('team', { article: ref.article, name: TEAM_NAMES[ref.name] ?? ref.name }, true)
  }

  private build() {
    const { facts } = this
    for (const row of facts.drivers)
      this.drivers.set(this.add('driver', row.driver).id, row)
    for (const row of facts.circuits)
      this.circuits.set(this.add('circuit', row.circuit).id, row)
    // Teams are named the way the results name them, so "Lotus" and "Team Lotus" are one.
    for (const race of facts.races)
      this.team(race.team)
    for (const row of facts.teams) {
      const id = this.team(row.team)
      const last = Math.max(...(row.seasons.match(/\d{4}/g) ?? ['0']).map(Number), row.current ? 2026 : 0)
      const known = this.teams.get(id)
      this.teams.set(id, { current: row.current || (known?.current ?? false), podiums: row.podiums + (known?.podiums ?? 0), lastSeason: Math.max(last, known?.lastSeason ?? 0) })
    }
    for (const boss of BOSSES)
      this.add('boss', { article: boss.article, name: boss.name }).aliases.push(...(boss.aliases ?? []))
    this.races = facts.races.map(race => ({
      year: race.year,
      grandPrix: race.grandPrix,
      circuit: this.resolve('circuit', race.circuit),
      winners: race.winners.map(w => this.resolve('driver', w)),
      pole: race.pole.map(p => this.resolve('driver', p)),
      team: this.team(race.team),
    }))
    this.entries = facts.entries.map(entry => ({ year: entry.year, driver: this.resolve('driver', entry.driver, true), team: this.team(entry.team) }))
    this.driverChampions = facts.driverChampions.map(c => ({ year: c.year, driver: this.resolve('driver', c.driver), team: this.team(c.team) }))
    this.teamChampions = facts.teamChampions.map(c => ({ year: c.year, team: this.team(c.team) }))
    for (const entity of this.entities.values()) {
      const alias = entity.kind === 'circuit' ? CIRCUIT_ALIASES[entity.name] : undefined
      if (alias)
        entity.aliases.unshift(alias)
    }
  }

  /** The id of a named answer, for questions about one team or driver. Fails when the name is unknown. */
  id(kind: Kind, name: string): string {
    return this.byName.get(this.key(kind, name)) ?? fail(`no ${kind} named ${name}`)
  }

  entity(id: string): Entity {
    return this.entities.get(id) ?? fail(`no answer ${id}`)
  }
}

function fail(message: string): never {
  throw new Error(message)
}
