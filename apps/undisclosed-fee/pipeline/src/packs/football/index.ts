import type { SportPack } from '../../pack'
import { fileURLToPath } from 'node:url'
import { wikidataClient } from '@ld/ingest'
import { wikimediaHttp } from '@ld/ingest/wikipedia'
import { seedContent } from '@ld/undisclosed-fee-content'
import { football } from '@ld/undisclosed-fee-core/editions/football'
import { definePack } from '../../pack'
import config from './config'
import { footballDomain } from './domain'
import apiFootball from './sources/apiFootball'
import wikidata from './sources/wikidata'
import wikipedia from './sources/wikipedia'
import { exclusions } from './steps/exclusions'
import { loadWikipedia } from './steps/wikipedia'
import { loadWikipediaPages } from './steps/wikipediaPages'
import { factTemplates } from './templates'
import { LIST_TEMPLATES } from './templates/lists'
import { importFromWikidata, searchWikidata } from './wikidata-people'

// Football: Wikidata, Wikipedia and (with a key) API-Football, templates over clubs, countries and honours, and the
// hand-kept lists. It ships with the engine because the engine's own tests run on it.

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export const footballPack: SportPack = definePack({
  id: 'football',
  edition: football,
  config,
  domain: footballDomain,
  answerKinds: {
    player: { entity: 'person', relations: ['played_for', 'played_for_country'] },
    manager: { entity: 'person', relations: ['managed', 'managed_country'] },
    club: { entity: 'club' },
    stadium: { entity: 'stadium' },
    country: { entity: 'country', label: 'countries' },
    league: { entity: 'league' },
  },
  sources: { wikidata, wikipedia, apiFootball },
  seed: seedContent,
  templates: factTemplates,
  listTemplates: LIST_TEMPLATES,
  slotChoices: (slot, things, facts) => things
    // Only a club loaded in full has a squad worth asking about.
    .filter(t => slot.kind !== 'club' || t.meta.loaded === true)
    .filter(t => slot.kind !== 'manager' || facts.about('managed', t.id).length > 0),
  dirs: { data: here('../../../.data/'), out: here('../../../out/'), lists: here('./lists/'), scopes: here('./scopes/') },
  api: '@ld/api-undisclosed-fee',
  commands: {
    'exclusions': {
      usage: 'exclusions                           drop playing spells of non-footballers and women already loaded',
      run: (ctx, { env, say }) => exclusions(ctx, wikidataClient(wikimediaHttp(env, say))),
    },
    'load wikipedia': {
      usage: 'load wikipedia [--limit n] [--fresh]   infobox careers for people already loaded (most prominent first)',
      run: (ctx, { values }) => loadWikipedia(ctx, { limit: values.limit === undefined ? undefined : Number(values.limit), fresh: values.fresh === true }),
    },
    'load wikipedia-pages': {
      usage: 'load wikipedia-pages [--fresh]       manager lists, international lists, tournament squads and grounds',
      run: (ctx, { values, env, say }) => loadWikipediaPages(ctx, wikidataClient(wikimediaHttp(env, say)), { fresh: values.fresh === true }),
    },
  },
  // A load is followed by the infoboxes of the people it named, when the wikipedia source is on (`run --limit` caps it).
  afterLoad: async (ctx, { limit }) => (ctx.registry.active.some(a => a.id === 'wikipedia') ? { step: 'wikipedia', counts: await loadWikipedia(ctx, { limit }), notes: [] } : null),
  jobs: {
    // Reads Wikipedia's infoboxes for the best-known people not yet read. Asks Wikipedia, so it takes a minute or two;
    // a rerun carries on with the next people. The question steps follow (see `runJob`).
    wikipedia: { label: 'Reading Wikipedia for the best-known 200 people', run: ({ ctx }) => loadWikipedia(ctx, { limit: 200 }), rebuild: true, button: { label: 'Read Wikipedia', about: 'Wikipedia\'s infoboxes fill in careers Wikidata misses. Each go reads the next 200 best-known people, then rebuilds.' } },
  },
  people: {
    search: (ctx, http, query) => searchWikidata(ctx, http, query),
    add: (ctx, http, ids) => importFromWikidata(ctx, wikidataClient(http), ids),
  },
  words: { career: 'clubs', noCareer: 'No clubs on record.', examplePrompt: 'Name a player who scored in an FA Cup final', fans: 'UK football fans' },
  trial: { 'played-for-both': 8, 'capped-and-club': 4, 'nationality-at-club': 4, 'managed-club': 4 },
})
