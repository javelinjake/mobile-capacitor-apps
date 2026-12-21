import type { PeopleLookup, SportPack } from '../../pack'
import type { Route } from '../api'
import type { MatchDecision } from '../matches'
import { asBody, maybeNumber, maybeText, maybeTexts, nullableNumber, nullableText, oneOf, queryNumber, queryText, text } from '../input'
import { ReviewError } from '../log'
import { acceptLikely, decideMatches, listMatches } from '../matches'
import { createPerson, editPerson, getPerson, rolesOf } from '../people'
import { searchEntities } from '../read'
import { APPLY } from './studio'

/** The sport's outside look-up of people, refusing when it has none or it cannot be reached. */
function lookup(pack: SportPack, wikimedia: unknown): PeopleLookup {
  if (!pack.people)
    throw new ReviewError(`${pack.id} has no outside source to add people from.`, 404)
  if (!wikimedia)
    throw new ReviewError('Wikidata is not reachable from here.', 409)
  return pack.people
}

const STATES = ['waiting', 'decided', 'all'] as const
const DECISIONS = ['pending', 'same', 'different'] as const

export const peopleRoutes: Route[] = [
  {
    method: 'GET',
    path: '/matches',
    handle: ({ ctx }, { query }) => listMatches(ctx, {
      state: oneOf(queryText(query, 'state'), STATES, 'state'),
      search: queryText(query, 'search'),
      limit: queryNumber(query, 'limit'),
      offset: queryNumber(query, 'offset'),
    }),
  },
  { method: 'POST', path: '/matches/likely', handle: async ({ ctx }) => ({ decided: await acceptLikely(ctx) }) },
  {
    method: 'POST',
    path: '/matches/:candidate',
    handle: ({ ctx }, { params, body }) => {
      const raw = body.decisions
      if (!Array.isArray(raw))
        throw new ReviewError('decisions is a list.')
      const decisions: MatchDecision[] = raw.map((item) => {
        const d = asBody(item)
        return { source: text(d, 'source'), externalId: text(d, 'externalId'), status: oneOf(text(d, 'status'), DECISIONS, 'status')! }
      })
      return decideMatches(ctx, params.candidate!, decisions)
    },
  },
  {
    method: 'GET',
    path: '/people',
    handle: ({ ctx }, { query }) => searchEntities(ctx, queryText(query, 'q') ?? '', { kind: 'person', limit: queryNumber(query, 'limit') ?? 30 }),
  },
  {
    method: 'POST',
    path: '/people',
    handle: async ({ ctx }, { body }) => ({
      id: await createPerson(ctx, {
        name: text(body, 'name'),
        role: oneOf(text(body, 'role'), rolesOf(ctx.pack), 'role')!,
        fame: maybeNumber(body, 'fame') ?? 30,
        birthDate: maybeText(body, 'birthDate') || undefined,
        aliases: maybeTexts(body, 'aliases'),
      }),
    }),
  },
  { method: 'GET', path: '/people/:id', handle: ({ ctx }, { params }) => getPerson(ctx, params.id!) },
  {
    method: 'PATCH',
    path: '/people/:id',
    handle: ({ ctx }, { params, body }) => {
      const role = body.role === null ? null : oneOf(maybeText(body, 'role'), rolesOf(ctx.pack), 'role')
      return editPerson(ctx, params.id!, {
        name: maybeText(body, 'name'),
        aliases: maybeTexts(body, 'aliases'),
        fameOverride: nullableNumber(body, 'fameOverride'),
        birthDate: nullableText(body, 'birthDate'),
        role,
      })
    },
  },
  {
    method: 'GET',
    path: '/wikidata/search',
    handle: ({ ctx, wikimedia }, { query }) => {
      const people = lookup(ctx.pack, wikimedia)
      return people.search(ctx, wikimedia!, queryText(query, 'q') ?? '')
    },
  },
  {
    method: 'POST',
    path: '/wikidata/import',
    duringJob: true,
    handle: async (studio, { body }) => {
      const { ctx, jobs, wikimedia } = studio
      const people = lookup(ctx.pack, wikimedia)
      const ids = maybeTexts(body, 'ids') ?? []
      return jobs.start('import', 'Adding from Wikidata', async () => {
        const done = await people.add(ctx, wikimedia!, ids)
        ctx.log(`Stored ${done.people.map(p => p.name).join(', ')} with ${done.spells} spells at known clubs. Joining them in...`)
        await APPLY.run(studio)
      })
    },
  },
]
