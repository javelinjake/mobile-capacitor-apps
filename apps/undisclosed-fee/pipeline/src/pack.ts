import type { Domain, PoliteHttp, StepResult } from '@ld/ingest'
import type { ContentBundle, Edition } from '@ld/undisclosed-fee-core'
import type { FeeConfig } from './config'
import type { FeeContext } from './context'
import type { Facts, Thing } from './templates/facts'
import type { ListTemplate, Template } from './templates/types'

// A sport plug-in: everything the pipeline and Studio need to know about one sport. The engine (this package) holds
// no sport. Football's plug-in is `packs/football`; another sport's lives in its content package and calls the engine
// with it (see `bundlePack` for one made from a content bundle).

export interface AnswerKindSpec {
  /** The kind of entity that answers it: `person` for players and managers, `club` for clubs. */
  entity: string
  /**
   * For a game role (a person's kind in the game, such as `player`): the relations that make an entity one, so an
   * exported person who has `played_for` something is a player. Most specific first.
   */
  relations?: string[]
  /** How Studio says it, plural ("players"). Defaults to the kind with an s. */
  label?: string
}

/** A command only this sport has, for the command line. */
export interface PackCommand {
  usage: string
  run: (ctx: import('./context').FullContext, options: { values: Record<string, string | boolean | undefined>, env: Record<string, string | undefined>, say: (line: string) => void }) => Promise<unknown>
}

/** Someone an outside source has, found by name. */
export interface PersonHit {
  /** Their id on that source. */
  id: string
  label: string
  description: string | null
  /** Who they already are in the data, if anyone. */
  known: { id: string, name: string } | null
}

/** Studio's look-up of people on an outside source, such as Wikidata, where the sport has one. */
export interface PeopleLookup {
  search: (ctx: FeeContext, http: PoliteHttp, query: string) => Promise<PersonHit[]>
  /** Stores them with their careers, then Studio joins them in. */
  add: (ctx: FeeContext, http: PoliteHttp, ids: string[]) => Promise<{ people: Array<{ name: string }>, spells: number }>
}

export interface SportPack {
  /** The edition's id: `football`, `rugby`. */
  id: string
  /** Its game edition: topics, roles and the game config an export is checked against. */
  edition: Edition
  config: FeeConfig
  domain: Domain
  /** Every kind a question may ask for. The edition's roles must be among them. */
  answerKinds: Record<string, AnswerKindSpec>
  /** The sport's own sources by id. The engine adds `seed`, `lists`, `pageviews` and `sitelinks`. */
  sources: Record<string, import('./sources/types').SourceFactory>
  /** The game's current content: its people keep their ids, and with `seedQuestions` its questions are loaded too. */
  seed: ContentBundle
  /** Load the seed's questions as approved questions (a sport whose questions are written or generated elsewhere). */
  seedQuestions?: boolean
  templates: Template[]
  listTemplates: Record<string, ListTemplate>
  /** Narrows what fills a slot beyond fame, such as only clubs loaded in full. */
  slotChoices?: (slot: { kind: string, minFame: number }, things: Thing[], facts: Facts) => Thing[]
  /** Folders, absolute. `lists`: hand-kept list files. `scopes`: named load scopes. `data`: the local database. */
  dirs: { data: string, out: string, lists: string, scopes?: string }
  /** The api that imports an export, for the hint Studio shows. */
  api: string
  commands?: Record<string, PackCommand>
  /** A step `run` takes after loading and merging, before fame and questions: football reads Wikipedia's infoboxes. */
  afterLoad?: (ctx: import('./context').FullContext, options: { limit?: number }) => Promise<StepResult | null>
  /** Extra Studio jobs, keyed by the name a screen starts them by. */
  jobs?: Record<string, import('./review/routes/studio').Job>
  people?: PeopleLookup
  /** Studio's words for this sport. */
  words?: { career?: string, noCareer?: string, examplePrompt?: string, fans?: string }
  /** How many of each template's questions the trial report shows first. */
  trial?: Record<string, number>
}

export const definePack = (pack: SportPack): SportPack => pack

/** The edition role an answer kind is, if it is one. */
export const isRole = (pack: SportPack, kind: string) => pack.edition.roles.some(role => role.id === kind)

/** The entity kind that answers this kind of question. */
export const entityKindOf = (pack: SportPack, kind: string) => pack.answerKinds[kind]?.entity ?? kind

/** Every relation that makes someone one of the edition's roles: their career, as Studio shows it. */
export const careerRelations = (pack: SportPack) => [...new Set(pack.edition.roles.flatMap(role => pack.answerKinds[role.id]?.relations ?? []))]

export const topicIds = (pack: SportPack) => pack.edition.topics.map(topic => topic.id)
