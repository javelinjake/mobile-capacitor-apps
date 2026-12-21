import type { WikidataClient } from '@ld/ingest'
import type { FeeContext } from '../../../context'
import { mergeFacts } from '@ld/ingest'
import * as sparql from '../sources/wikidata/queries'

// A load leaves out the playing spells of people who are not footballers, and of women (see `outsiders`). This applies
// the same rules to people loaded before a rule existed: it asks Wikidata about everyone with a playing spell, removes
// the spells of those the rules leave out, and rebuilds the facts. Questions follow on the next run of the steps.

export interface Excluded {
  checked: number
  people: Array<{ id: string, name: string }>
  /** Playing spells removed from the source records. */
  removed: number
}

export async function exclusions(ctx: FeeContext, client: WikidataClient, options: { batch?: number } = {}): Promise<Excluded> {
  const size = options.batch ?? 400
  const ids = (await ctx.db.query<{ id: string }>(`select distinct subject_external_id as id from pipeline.source_facts
    where source = 'wikidata' and relation like 'played\\_for%' order by 1`)).map(r => r.id)
  ctx.log(`Checking ${ids.length} people with playing spells, ${size} at a time.`)
  const out = new Set<string>()
  for (let i = 0; i < ids.length; i += size) {
    for (const row of await client.query(sparql.outsiders(ids.slice(i, i + size))))
      out.add(row.person!)
    ctx.log(`  ${Math.min(i + size, ids.length)} of ${ids.length} checked, ${out.size} to leave out.`)
  }
  const wanted = [...out]
  if (wanted.length === 0) {
    ctx.log('Nobody to leave out.')
    return { checked: ids.length, people: [], removed: 0 }
  }
  const people = await ctx.db.query<{ id: string, name: string }>(`select external_id as id, coalesce(payload->>'name', external_id) as name
    from pipeline.source_records where source = 'wikidata' and external_id = any($1::text[]) order by 2`, [wanted])
  const removed = await ctx.db.query(`delete from pipeline.source_facts where source = 'wikidata' and relation like 'played\\_for%'
    and subject_external_id = any($1::text[]) returning 1`, [wanted])
  ctx.log(`Removed ${removed.length} playing spells from ${people.length} people: ${people.slice(0, 30).map(p => p.name).join(', ')}${people.length > 30 ? ', ...' : ''}`)
  await mergeFacts(ctx)
  ctx.log('Facts rebuilt. Run the question steps again (pipeline run, or Rebuild questions in Studio) to update the questions.')
  return { checked: ids.length, people, removed: removed.length }
}
