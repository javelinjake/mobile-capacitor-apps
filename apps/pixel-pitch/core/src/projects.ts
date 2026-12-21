import type { PlayerLookup } from './club'
import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import type { HonourKind, ProjectId } from './config-matchday'
import type { FlowContext, FlowResult } from './flow'
import { cupById } from './cup'
import { GameRuleError } from './errors'
import { leagueName } from './league-names'
import { payWithPile } from './stadium-pile'

// Club projects: what an established club builds at its ground once every stand is built in full. Each commemorates
// something the club has done, takes its time in one project slot of its own (beside the build slot), finishes by the
// server's clock while the app is closed, and can be put on show again for nothing later. Nothing here touches a
// match, a footballer, energy or income.

/** Something a project commemorates: a promotion, a title, a cup, a footballer or the club itself. */
export interface Honour {
  kind: HonourKind
  /** Stable, so a project commemorates each honour once: `title:5`, `cup:county:1790000000000`, `player:p12`, `club:100`. */
  ref: string
  label: string
}

export interface ProjectBuild {
  projectId: ProjectId
  edition: number
  honour: Honour
  cost: number
  readyAt: number
}

export interface DoneProject {
  /** `banner:2`: the project and its edition. */
  id: string
  projectId: ProjectId
  edition: number
  honour: Honour
  doneAt: number
}

export interface ProjectsState {
  build: ProjectBuild | null
  done: DoneProject[]
  /** The edition on show for each project, by `DoneProject.id`. One of each at a time. */
  equipped: Partial<Record<ProjectId, string>>
}

export const newProjectsState = (): ProjectsState => ({ build: null, done: [], equipped: {} })

const HOUR = 60 * 60 * 1000

export type ProjectDef = GameConfig['matchday']['projects']['list'][number]

export const projectOf = (id: string, config: GameConfig): ProjectDef | null => config.matchday.projects.list.find(project => project.id === id) ?? null

/** Every stand built in full: when projects open. */
export function standsComplete(state: Pick<ClubState, 'idle'>, config: GameConfig): boolean {
  return config.stadium.stands.every((stand, index) => (state.idle.stands[index] ?? 0) >= stand.cost.length)
}

/** Whether the club can see projects at all, and start one. */
export function projectsOpen(state: Pick<ClubState, 'idle'>, config: GameConfig): boolean {
  return config.matchday.switches.projects && standsComplete(state, config)
}

const ordinal = (count: number) => `${count.toLocaleString('en-GB')}${['th', 'st', 'nd', 'rd'][count % 100 >= 11 && count % 100 <= 13 ? 0 : Math.min(count % 10, 4) % 4] ?? 'th'}`

/**
 * Everything the club could commemorate, oldest first: its founding and match anniversaries, its promotions and
 * titles, its cups, and its footballers with `playerApps` appearances or more.
 */
export function clubHonours(state: Pick<ClubState, 'trophies' | 'careers' | 'league'>, players: PlayerLookup, config: GameConfig): Honour[] {
  const { anniversaries, playerApps } = config.matchday.projects
  const honours: Honour[] = [{ kind: 'club', ref: 'club:founded', label: 'The club\'s founding' }]
  for (const count of anniversaries) {
    if (state.league.fixtureNo >= count)
      honours.push({ kind: 'club', ref: `club:${count}`, label: `The club's ${ordinal(count)} match` })
  }
  for (const trophy of state.trophies) {
    if (trophy.cup) {
      honours.push({ kind: 'cup', ref: `cup:${trophy.cup}:${trophy.at}`, label: `${cupById(trophy.cup, config)?.name ?? 'Cup'} winners` })
      continue
    }
    honours.push({ kind: 'promotion', ref: `promotion:${trophy.tier}`, label: `Promoted to ${leagueName(trophy.tier, config)}` })
    if (trophy.champion)
      honours.push({ kind: 'title', ref: `title:${trophy.tier}`, label: `${leagueName(trophy.tier - 1, config)} champions` })
  }
  const careers = Object.entries(state.careers ?? {})
    .filter(([, career]) => career.stats.apps >= playerApps)
    .sort(([a, x], [b, y]) => (x.first ?? 0) - (y.first ?? 0) || a.localeCompare(b))
  for (const [playerId, career] of careers) {
    const name = players(playerId)?.name
    if (name)
      honours.push({ kind: 'player', ref: `player:${playerId}`, label: `${name}, ${career.stats.apps.toLocaleString('en-GB')} appearances` })
  }
  return honours
}

/** The honours a project can still commemorate: of its kinds, and not yet commemorated by that project. */
export function projectHonours(state: ClubState, project: ProjectDef, players: PlayerLookup, config: GameConfig): Honour[] {
  const used = new Set([...state.projects.done, ...(state.projects.build ? [state.projects.build] : [])].filter(entry => entry.projectId === project.id).map(entry => entry.honour.ref))
  return clubHonours(state, players, config).filter(honour => project.honours.includes(honour.kind) && !used.has(honour.ref))
}

/** The next edition of a project: one more than those built or building. */
export function nextEdition(state: Pick<ClubState, 'projects'>, projectId: ProjectId): number {
  const built = state.projects.done.filter(entry => entry.projectId === projectId).length
  return built + (state.projects.build?.projectId === projectId ? 1 : 0) + 1
}

/** What an edition costs: the first edition's price, times `growth` for each edition after, at most `maxMultiple` times. */
export function projectPrice(project: ProjectDef, edition: number, config: GameConfig): number {
  const { growth, maxMultiple } = config.matchday.projects
  return Math.round(project.coins * Math.min(maxMultiple, growth ** Math.max(0, edition - 1)) / 100) * 100
}

/** Finishes the project under way if its time has come, and puts it on show. Part of `syncClub`. */
export function settleProject(state: ClubState, now: number): { state: ClubState, finished: DoneProject | null } {
  const build = state.projects?.build
  if (!build || build.readyAt > now)
    return { state, finished: null }
  const done: DoneProject = { id: `${build.projectId}:${build.edition}`, projectId: build.projectId, edition: build.edition, honour: build.honour, doneAt: build.readyAt }
  return {
    state: { ...state, projects: { build: null, done: [...state.projects.done, done], equipped: { ...state.projects.equipped, [build.projectId]: done.id } } },
    finished: done,
  }
}

/**
 * Starts a project, for the honour and at the price the manager saw: projects open, the slot free, the honour still
 * one this project can commemorate, the price unchanged and the coins there (with the stadium's pile, as for a stand).
 */
export function startProject(ctx: FlowContext, input: { projectId: string, honour: string, cost: number }): FlowResult<{ build: ProjectBuild }> {
  const { state, config, now, players } = ctx
  if (!config.matchday.switches.projects)
    throw new GameRuleError('projects-off', 'Club projects are closed.')
  if (!standsComplete(state, config))
    throw new GameRuleError('locked', 'Club projects open when every stand is built in full.')
  const project = projectOf(input.projectId, config)
  if (!project)
    throw new GameRuleError('project', 'There is no such project.')
  if (state.projects.build)
    throw new GameRuleError('building', `The ${projectOf(state.projects.build.projectId, config)?.name ?? 'project'} is still being built. One project at a time.`)
  const honour = projectHonours(state, project, players, config).find(entry => entry.ref === input.honour)
  if (!honour)
    throw new GameRuleError('honour', `The ${project.name} cannot commemorate that. Look again.`)
  const edition = nextEdition(state, project.id)
  const cost = projectPrice(project, edition, config)
  if (cost !== input.cost)
    throw new GameRuleError('price-changed', `The ${project.name} now costs ${cost.toLocaleString('en-GB')} coins. Look again.`)
  const paid = payWithPile(state, cost, config, now)
  if (!paid)
    throw new GameRuleError('coins', `The ${project.name} costs ${cost.toLocaleString('en-GB')} coins.`)
  const build: ProjectBuild = { projectId: project.id, edition, honour, cost, readyAt: now + project.hours * HOUR }
  const started: ClubState = { ...paid.state, projects: { ...paid.state.projects, build } }
  const settled = settleProject(started, now)
  return {
    state: settled.state,
    ledger: [...paid.ledger, { currency: 'coins', amount: -cost, reason: 'project', ref: `${project.id}:${edition}` }],
    extra: { build },
  }
}

/** Puts a finished edition of a project on show, or takes that project off show (null). Free, as often as liked. */
export function equipProject(ctx: FlowContext, input: { projectId: string, doneId: string | null }): FlowResult {
  const { state, config } = ctx
  const project = projectOf(input.projectId, config)
  if (!project)
    throw new GameRuleError('project', 'There is no such project.')
  if (input.doneId !== null && !state.projects.done.some(entry => entry.id === input.doneId && entry.projectId === project.id))
    throw new GameRuleError('not-built', `That ${project.name} has not been built.`)
  const equipped = { ...state.projects.equipped }
  if (input.doneId === null)
    delete equipped[project.id]
  else
    equipped[project.id] = input.doneId
  return { state: { ...state, projects: { ...state.projects, equipped } } }
}

/** What is on show at the ground: each equipped project with what it commemorates, in the config's order. */
export interface GroundDecor {
  projectId: ProjectId
  edition: number
  label: string
}

export function groundDecor(state: Pick<ClubState, 'projects'>, config: GameConfig): GroundDecor[] {
  const projects = state.projects ?? newProjectsState()
  return config.matchday.projects.list.flatMap((project) => {
    const id = projects.equipped[project.id]
    const done = id ? projects.done.find(entry => entry.id === id) : undefined
    return done ? [{ projectId: project.id, edition: done.edition, label: done.honour.label }] : []
  })
}
