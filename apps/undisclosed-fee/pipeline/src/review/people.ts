import type { Queryable } from '@ld/ingest'
import type { FeeContext } from '../context'
import type { SportPack } from '../pack'
import type { LogEntry } from './log'
import type { Career } from './matches'
import { freeId, matchKey } from '@ld/ingest'
import { careerRelations, entityKindOf } from '../pack'
import { history, record, ReviewError } from './log'
import { registerRestorer } from './undo'

// People: fixing a name, an alias or a fame figure, and adding someone the data does not have. A person's own edits
// outrank every source, so no later rebuild undoes them.

/** Above every source's trust: a name a person set is never replaced by a source's. */
export const EDITOR_TRUST = 100

/** The roles a person can have in the game: the edition's. */
export const rolesOf = (pack: SportPack) => pack.edition.roles.map(role => role.id)

export interface PersonView {
  id: string
  kind: string
  name: string
  aliases: string[]
  /** Aliases a person took away: sources that give them again are ignored. */
  droppedAliases: string[]
  birthDate: string | null
  /** The fame the game uses: the override when there is one. */
  fame: number | null
  fameFromData: number | null
  fameSource: string | null
  fameOverride: number | null
  role: string | null
  /** Added by hand rather than from a source. */
  manual: boolean
  /** In the game's own list of people, whose name and fame the game keeps. */
  inGame: boolean
  sources: Array<{ source: string, externalId: string, url: string | null }>
  career: Career[]
  /** Questions they answer. */
  questions: Array<{ id: string, prompt: string, status: string }>
  history: LogEntry[]
}

type Row = Record<string, unknown> & { id: string, kind: string, name: string, aliases: string[], meta: Record<string, unknown> }

async function row(db: Queryable, id: string): Promise<Row | null> {
  const [found] = await db.query<{ row: Row }>('select to_jsonb(e) as row from pipeline.entities e where id = $1', [id])
  return found?.row ?? null
}

export async function getPerson(ctx: FeeContext, id: string): Promise<PersonView> {
  const entity = await row(ctx.db, id)
  if (!entity)
    throw new ReviewError(`There is nobody with the id ${id}.`, 404)
  const sources = await ctx.db.query<{ source: string, externalId: string }>('select source, external_id as "externalId" from pipeline.entity_external_ids where entity_id = $1 order by source', [id])
  const career = await ctx.db.query<Career>(`select f.relation, o.name as object, f.start_year as start, f.end_year as "end" from pipeline.facts f join pipeline.entities o on o.id = f.object_id
    where f.subject_id = $1 and f.relation = any($2::text[]) order by f.start_year nulls last`, [id, careerRelations(ctx.pack)])
  const questions = await ctx.db.query<{ id: string, prompt: string, status: string }>(`select q.id, q.prompt, q.status from pipeline.question_answers a join pipeline.questions q on q.id = a.question_id
    where a.entity_id = $1 order by (q.status in ('approved', 'scheduled', 'used')) desc, q.prompt limit 100`, [id])
  const meta = entity.meta
  return {
    id: entity.id,
    kind: entity.kind,
    name: entity.name,
    aliases: entity.aliases,
    droppedAliases: Array.isArray(meta.droppedAliases) ? meta.droppedAliases as string[] : [],
    birthDate: (entity.birth_date as string | null) ?? null,
    fame: (entity.fame_override as number | null) ?? (entity.fame as number | null) ?? null,
    fameFromData: (entity.fame as number | null) ?? null,
    fameSource: (entity.fame_source as string | null) ?? null,
    fameOverride: (entity.fame_override as number | null) ?? null,
    role: typeof meta.role === 'string' ? meta.role : null,
    manual: meta.manual === true,
    inGame: typeof meta.seedId === 'string' || sources.some(s => s.source === 'seed'),
    sources: sources.map(s => ({ ...s, url: s.source === 'wikidata' ? `https://www.wikidata.org/wiki/${s.externalId}` : null })),
    career,
    questions,
    history: await history(ctx.db, 'person', id),
  }
}

export interface PersonPatch {
  name?: string
  aliases?: string[]
  /** 1 to 100, or null to use the data's again. */
  fameOverride?: number | null
  /** YYYY-MM-DD, or null. */
  birthDate?: string | null
  role?: string | null
}

function checkName(name: string): string {
  const clean = name.replace(/\s+/g, ' ').trim()
  if (clean.length < 2 || clean.length > 80)
    throw new ReviewError('A name needs 2 to 80 characters.')
  return clean
}

function checkFame(fame: number): number {
  if (!Number.isInteger(fame) || fame < 1 || fame > 100)
    throw new ReviewError('Fame is a whole number from 1 to 100.')
  return fame
}

function checkBirth(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)))
    throw new ReviewError('A birth date is written YYYY-MM-DD.')
  return date
}

export async function editPerson(ctx: FeeContext, id: string, patch: PersonPatch): Promise<PersonView> {
  await ctx.db.transaction(async (db) => {
    const before = await row(db, id)
    if (!before)
      throw new ReviewError(`There is nobody with the id ${id}.`, 404)
    if (before.kind !== 'person')
      throw new ReviewError('Only people can be edited here.')
    const meta = { ...before.meta }
    const said: string[] = []
    let name = before.name
    let aliases = before.aliases
    if (patch.name !== undefined && checkName(patch.name) !== before.name) {
      name = checkName(patch.name)
      // The old name stays findable, unless the person also took it out of the aliases below.
      aliases = [...new Set([...aliases, before.name])]
      meta.trust = EDITOR_TRUST
      said.push(`renamed from ${before.name}`)
    }
    if (patch.aliases !== undefined) {
      const wanted = [...new Set(patch.aliases.map(a => a.replace(/\s+/g, ' ').trim()).filter(a => a.length >= 2))]
      const dropped = new Set(Array.isArray(meta.droppedAliases) ? meta.droppedAliases as string[] : [])
      aliases.filter(a => !wanted.includes(a)).forEach(a => dropped.add(a))
      wanted.forEach(a => dropped.delete(a))
      meta.droppedAliases = [...dropped].sort()
      if (wanted.join('|') !== aliases.join('|'))
        said.push('aliases')
      aliases = wanted
    }
    aliases = aliases.filter(a => matchKey(a) !== matchKey(name)).sort()
    if (patch.role !== undefined) {
      if (patch.role === null)
        delete meta.role
      else if (rolesOf(ctx.pack).includes(patch.role))
        meta.role = patch.role
      else
        throw new ReviewError(`A person is one of: ${rolesOf(ctx.pack).join(', ')}.`)
      said.push(`role ${patch.role ?? 'from the data'}`)
    }
    const fameOverride = patch.fameOverride === undefined ? before.fame_override : patch.fameOverride === null ? null : checkFame(patch.fameOverride)
    if (fameOverride !== before.fame_override)
      said.push(fameOverride === null ? 'fame from the data' : `fame ${fameOverride}`)
    const birth = patch.birthDate === undefined ? before.birth_date : patch.birthDate === null ? null : checkBirth(patch.birthDate)
    if (birth !== before.birth_date)
      said.push('birth date')
    if (said.length === 0)
      return
    await db.query('update pipeline.entities set name = $2, aliases = $3::text[], meta = $4::jsonb, fame_override = $5, birth_date = $6::date, updated_at = now() where id = $1', [id, name, aliases, JSON.stringify(meta), fameOverride, birth])
    await record(db, { kind: 'person', target: id, action: 'edit', summary: `${name}: ${said.join(', ')}`, before, after: await row(db, id) })
  })
  return getPerson(ctx, id)
}

export interface NewPerson {
  name: string
  role: string
  fame: number
  birthDate?: string
  aliases?: string[]
}

/** Someone no source has. Their fame is set by hand, since nothing can look it up. Returns their id. */
export async function createPerson(ctx: FeeContext, input: NewPerson): Promise<string> {
  const name = checkName(input.name)
  if (!rolesOf(ctx.pack).includes(input.role))
    throw new ReviewError(`A person is one of: ${rolesOf(ctx.pack).join(', ')}.`)
  const fame = checkFame(input.fame)
  const birth = input.birthDate ? checkBirth(input.birthDate) : null
  return ctx.db.transaction(async (db) => {
    const taken = new Set((await db.query<{ id: string }>('select id from pipeline.entities where id like $1', [`${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20)}%`])).map(r => r.id))
    const id = freeId(name, { has: s => taken.has(s) }, birth?.slice(0, 4))
    const aliases = [...new Set((input.aliases ?? []).map(a => a.trim()).filter(a => a.length >= 2 && matchKey(a) !== matchKey(name)))]
    await db.query(`insert into pipeline.entities (id, kind, name, aliases, birth_date, fame_override, meta) values ($1, $7, $2, $3::text[], $4::date, $5, $6::jsonb)`, [id, name, aliases, birth, fame, JSON.stringify({ role: input.role, manual: true, trust: EDITOR_TRUST }), entityKindOf(ctx.pack, input.role)])
    await record(db, { kind: 'person', target: id, action: 'create', summary: `Added ${name} by hand`, before: null, after: await row(db, id) })
    return id
  })
}

registerRestorer('person', async (db, target, before) => {
  if (before === null) {
    const [used] = await db.query('select 1 from pipeline.question_answers where entity_id = $1 limit 1', [target])
    if (used)
      throw new ReviewError('They are an answer to a question now. Take them off it first.', 409)
    await db.query('delete from pipeline.entities where id = $1', [target])
    return
  }
  const saved = before as Row
  await db.query(`update pipeline.entities e set name = r.name, aliases = r.aliases, meta = r.meta, fame_override = r.fame_override, birth_date = r.birth_date, updated_at = now()
    from jsonb_populate_record(null::pipeline.entities, $2::jsonb) r where e.id = $1`, [target, JSON.stringify(saved)])
})
