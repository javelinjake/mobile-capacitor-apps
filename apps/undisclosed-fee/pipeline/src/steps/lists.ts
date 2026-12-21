import type { StepResult } from '@ld/ingest'
import type { FeeContext } from '../context'
import type { ListFile } from '../sources/lists/format'
import { inBatches, matchKey } from '@ld/ingest'
import { isPrimaryArticle } from '../names'

export interface Known { id: string, kind: string, name: string, aliases: string[], meta: Record<string, unknown> }

export function nameIndex(things: Known[]) {
  const names = new Map<string, Known[]>()
  const aliases = new Map<string, Known[]>()
  const add = (map: Map<string, Known[]>, kind: string, name: string, thing: Known) => {
    const key = `${kind}\n${matchKey(name)}`
    const had = map.get(key) ?? []
    if (!had.includes(thing))
      map.set(key, [...had, thing])
  }
  for (const thing of things) {
    add(names, thing.kind, thing.name, thing)
    thing.aliases.forEach(alias => add(aliases, thing.kind, alias, thing))
  }
  /** Everything a name could mean: things of that name, or else things with it as an alias. */
  const candidates = (kind: string, name: string): Known[] => names.get(`${kind}\n${matchKey(name)}`) ?? aliases.get(`${kind}\n${matchKey(name)}`) ?? []
  /** The one thing a name means, or null when none does or several do. A name beats an alias. */
  const find = (kind: string, name: string, article?: string): Known | null => {
    // An article title says which namesake is meant.
    if (article) {
      const titled = things.filter(t => t.kind === kind && t.meta.article === article)
      if (titled.length === 1)
        return titled[0]!
    }
    const key = `${kind}\n${matchKey(name)}`
    for (const found of [names.get(key), aliases.get(key)]) {
      if (!found)
        continue
      if (found.length === 1)
        return found[0]!
      const primary = found.filter(t => isPrimaryArticle(t.meta, name))
      return primary.length === 1 ? primary[0]! : null
    }
    return null
  }
  return Object.assign(find, { candidates })
}

/**
 * Puts the list files into the database, matching each member to an entity. A list with a member that matches nothing,
 * or more than one thing, is left out and reported: half a list would mark true answers wrong.
 */
export async function applyLists(ctx: FeeContext, options: { lists: ListFile[] }): Promise<StepResult> {
  const find = nameIndex(await ctx.db.query<Known>('select id, kind, name, aliases, meta from pipeline.entities'))
  const counts = { loaded: 0, held: 0, members: 0 }
  const notes: string[] = []
  for (const list of options.lists) {
    const members = list.members.map(member => ({ member, thing: find(list.memberKind, member.name, member.detail?.article) }))
    const missing = members.filter(m => !m.thing).map(m => m.member.name)
    const doubled = members.filter((m, i) => m.thing && members.findIndex(o => o.thing?.id === m.thing!.id) !== i).map(m => m.member.name)
    if (missing.length > 0 || doubled.length > 0) {
      counts.held += 1
      notes.push(`List ${list.id} not loaded.${missing.length > 0 ? ` No single match for: ${missing.join(', ')}.` : ''}${doubled.length > 0 ? ` Matched the same thing twice: ${doubled.join(', ')}.` : ''}`)
      await ctx.db.query('delete from pipeline.lists where id = $1', [list.id])
      continue
    }
    await ctx.db.transaction(async (tx) => {
      await tx.query(`insert into pipeline.lists (id, title, member_kind, template_id, subject, topic, source_url, notes, checked_on) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        on conflict (id) do update set title = excluded.title, member_kind = excluded.member_kind, template_id = excluded.template_id, subject = excluded.subject,
        topic = excluded.topic, source_url = excluded.source_url, notes = excluded.notes, checked_on = excluded.checked_on`, [list.id, list.title, list.memberKind, list.templateId, list.subject, list.topic, list.sourceUrl, list.notes ?? null, list.checkedOn])
      await tx.query('delete from pipeline.list_members where list_id = $1', [list.id])
      await inBatches(tx, members.map(m => ({ entity_id: m.thing!.id, detail: m.member.detail ?? {} })), `insert into pipeline.list_members (list_id, entity_id, detail)
        select $2, entity_id, detail from jsonb_to_recordset($1::jsonb) as r(entity_id text, detail jsonb)`, [list.id])
    })
    counts.loaded += 1
    counts.members += members.length
  }
  notes.forEach(ctx.log)
  ctx.log(`Lists: ${counts.loaded} loaded (${counts.members} members), ${counts.held} held back.`)
  return { step: 'lists', counts, notes }
}
