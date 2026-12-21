import type { FullContext } from '../../../context'
import type { WikipediaScope } from '../sources/wikipedia/adapter'
import { ingest, mergeFacts, reconcile } from '@ld/ingest'
import { SOURCE } from '../sources/wikipedia/adapter'

// Wikipedia is read for the people already held: each one's article is known from Wikidata, and what its infobox says
// joins them by the same Wikidata item. So this runs after a load and a reconcile, not as part of a scope.

export interface WikipediaOptions {
  /** Only the most prominent this many people (by how many Wikipedias cover them). Default: everyone with an article. */
  limit?: number
  /** Only these Wikidata items, such as people just added. */
  only?: ReadonlySet<string>
  /** Start again instead of carrying on an unfinished run. */
  fresh?: boolean
}

interface Row { id: string, title: string | null, name: string, aliases: string[] }

/** People, clubs and countries with a Wikidata item, as the adapter's scope. People come most prominent first. */
export async function wikipediaScope(ctx: FullContext, limit?: number): Promise<WikipediaScope> {
  const of = (kind: string, more = '') => ctx.db.query<Row>(`select min(x.external_id) as id, e.meta->>'article' as title, e.name, e.aliases
    from pipeline.entities e join pipeline.entity_external_ids x on x.entity_id = e.id and x.source = 'wikidata'
    where e.kind = $1 ${more} group by e.id order by coalesce((e.meta->>'sitelinks')::int, 0) desc, e.id`, [kind])
  const people = await of('person', `and e.meta->>'article' is not null`)
  const clubs = await of('club')
  const countries = await of('country')
  return {
    people: people.slice(0, limit ?? people.length).map(p => ({ id: p.id, title: p.title!, name: p.name })),
    clubs: clubs.map(c => ({ id: c.id, title: c.title ?? undefined, name: c.name, aliases: c.aliases })),
    countries: countries.map(c => ({ id: c.id, name: c.name, aliases: c.aliases })),
  }
}

/** Reads the infoboxes, joins what they say to the people held, and rebuilds the facts. Questions follow on a rerun. */
export async function loadWikipedia(ctx: FullContext, options: WikipediaOptions = {}): Promise<{ people: number, facts: number }> {
  if (!ctx.registry.active.some(a => a.id === SOURCE))
    throw new Error('The wikipedia source is switched off in pipeline.config.ts.')
  const all = await wikipediaScope(ctx, options.limit)
  const scope = options.only ? { ...all, people: all.people.filter(p => options.only!.has(p.id)) } : all
  ctx.log(`Reading ${scope.people.length} Wikipedia articles, 50 a request.`)
  const read = await ingest(ctx, { scope: { name: options.only ? `${SOURCE}-new` : SOURCE, wikipedia: scope }, source: SOURCE, fresh: options.fresh })
  await reconcile(ctx)
  await mergeFacts(ctx)
  ctx.log('Facts rebuilt. Run the question steps again (pipeline run, or Rebuild questions in Studio) to update the questions.')
  return { people: scope.people.length, facts: read.counts.facts ?? 0 }
}
