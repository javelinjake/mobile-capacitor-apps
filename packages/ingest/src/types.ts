import type { Db } from './db/db'

/** One thing as a source describes it. Nothing outside the adapter sees the source's own format. */
export interface RawEntity {
  source: string
  externalId: string
  kind: string
  name: string
  aliases?: string[]
  /** YYYY-MM-DD, people only. Used to tell namesakes apart. */
  birthDate?: string
  country?: string
  /** Ids this source holds for other sources, as { sourceId: externalId }. They make matching certain. */
  otherIds?: Record<string, string>
  /** Anything else the project wants on the entity, such as an article title to look fame up by. */
  meta?: Record<string, unknown>
}

export interface RawFact {
  source: string
  subject: { externalId: string }
  relation: string
  object: { externalId: string }
  startYear?: number
  endYear?: number
  qualifiers?: Record<string, unknown>
  sourceUrl?: string
}

/** Where to carry on from. The adapter owns its shape; it must survive a round trip through JSON. */
export type Cursor = Record<string, unknown>

/** One resumable page: what was read, and the cursor that follows it. */
export interface Page {
  entities: RawEntity[]
  facts: RawFact[]
  cursor: Cursor
}

export interface Scope {
  name: string
  [key: string]: unknown
}

export interface EntityRef {
  id: string
  kind: string
  name: string
  externalIds: Record<string, string>
  meta: Record<string, unknown>
}

/** A fame figure: `raw` (a count such as page views, scaled by the fame step) or `fame` (already 1 to 100). */
export interface FameRecord {
  entityId: string
  raw?: number
  fame?: number
}

export interface Claim {
  factId: number
  relation: string
  subject: EntityRef
  object: EntityRef
  startYear?: number
  endYear?: number
}

export type Verdict = 'confirms' | 'denies' | 'unknown'

export type Capability = 'entities' | 'facts' | 'fame' | 'verify'

export interface SourceAdapter {
  id: string
  provides: Capability[]
  isConfigured: (env: Record<string, string | undefined>) => boolean
  /** Entities and facts for a scope, from `cursor` on. */
  load?: (scope: Scope, cursor?: Cursor) => AsyncIterable<Page>
  loadFame?: (entities: EntityRef[]) => AsyncIterable<FameRecord[]>
  /** One verdict per claim, in order. */
  verify?: (claims: Claim[]) => Promise<Verdict[]>
}

export interface SourceSettings {
  enabled: boolean
  /** 1 unchecked, 2 a maintained database, 3 checked by hand. */
  trust?: number
  /** Where sources disagree about a fact, this one's years and details are taken, and it is no conflict. */
  settles?: boolean
  keyEnv?: string
}

/** What the project knows that the framework does not. */
export interface Domain {
  /** Kinds matched by name and birth date. Every other kind is matched by name and country. */
  personKinds: string[]
  /** Kinds whose name alone identifies them, such as countries. */
  nameIsIdentity: string[]
  /**
   * A last chance to match a record on name alone, where the project has stronger evidence. Returns the candidate's
   * id, or null to leave it queued for a person.
   */
  autoMatch?: (record: RawEntity, candidates: MatchCandidate[]) => string | null
}

export interface MatchCandidate {
  id: string
  kind: string
  name: string
  birthDate: string | null
  meta: Record<string, unknown>
}

export interface PipelineConfig {
  sources: Record<string, SourceSettings>
  verification: { minSources: number }
  fame: {
    /** Which fame wins when several sources have one, first first. */
    priority: string[]
    /** Raw counts at or below `floor` read as 1, at or above the `ceilingQuantile` of their kind as 100. */
    floor: number
    /** A different floor for a source whose raw counts are on another scale. */
    floors?: Record<string, number>
    ceilingQuantile: number
    /** A fixed ceiling for a source, so what else is loaded never changes anyone's fame. */
    ceilings?: Record<string, number>
  }
}

export interface StepContext<Config extends PipelineConfig = PipelineConfig> {
  db: Db
  config: Config
  log: (line: string) => void
}

export interface StepResult {
  step: string
  counts: Record<string, number>
  notes: string[]
}
