import type { ActionContext } from '@ld/backend'
import type { ColourId, Driver, Me } from '@ld/one-lap-core'
import type { Reads } from './shared'
import { findAll, lockName } from '@ld/backend'
import { colourOf, COLOURS, DRIVER_NAME_LENGTH, firstColour, seasonById } from '@ld/one-lap-core'
import { hasBlockedWord } from '@ld/utils/string/word-filter'
import { me, ownerOf, refuse, server } from './shared'

/** The seasons each of these people have bought. */
export async function seasonsOf({ payload, req }: Reads, userIds: number[]): Promise<Map<number, string[]>> {
  const seasons = new Map<number, string[]>(userIds.map(id => [id, []]))
  if (userIds.length === 0)
    return seasons
  const docs = await findAll(payload, { collection: 'entitlements', where: { and: [{ owner: { in: userIds } }, { active: { equals: true } }] }, ...server, req })
  for (const doc of docs) {
    if (seasonById(doc.entitlement))
      seasons.get(ownerOf(doc))?.push(doc.entitlement)
  }
  return seasons
}

/** Names and cars. Somebody who has not been here before has no name yet and one of the free colours. */
export async function driversOf({ payload, req }: Reads, userIds: number[]): Promise<Driver[]> {
  const docs = userIds.length === 0 ? [] : await findAll(payload, { collection: 'racers', where: { owner: { in: userIds } }, ...server, req })
  const known = new Map(docs.map(doc => [ownerOf(doc), doc]))
  return userIds.map((id) => {
    const doc = known.get(id)
    return { id: String(id), name: doc?.name || null, colour: doc ? colourOf(doc.colour).id : firstColour(id) }
  })
}

export async function meAsDriver(ctx: ActionContext): Promise<Me> {
  const [driver] = await driversOf(ctx, [me(ctx)])
  return { ...driver!, seasons: (await seasonsOf(ctx, [me(ctx)])).get(me(ctx))! }
}

function cleanName(value: unknown): string {
  const name = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
  if (name.length < DRIVER_NAME_LENGTH.least || name.length > DRIVER_NAME_LENGTH.most)
    throw refuse('bad-name', `A name is up to ${DRIVER_NAME_LENGTH.most} letters.`)
  if (hasBlockedWord(name))
    throw refuse('bad-name', 'Pick a different name.')
  return name
}

async function allowedColour(ctx: ActionContext, value: unknown): Promise<ColourId> {
  const colour = COLOURS.find(one => one.id === value)
  if (!colour)
    throw refuse('bad-colour', 'There is no such colour.')
  if (colour.needsSeason && (await seasonsOf(ctx, [me(ctx)])).get(me(ctx))!.length === 0)
    throw refuse('season-needed', `${colour.name} comes with a season.`, 403)
  return colour.id
}

/** Changes the caller's name or colour, whichever is sent. */
export async function saveMe(ctx: ActionContext, change: { name?: unknown, colour?: unknown }) {
  const data = {
    ...(change.name === undefined ? {} : { name: cleanName(change.name) }),
    ...(change.colour === undefined ? {} : { colour: await allowedColour(ctx, change.colour) }),
  }
  await lockName(ctx.req, `one-lap:racer:${me(ctx)}`)
  const found = await ctx.payload.find({ collection: 'racers', where: { owner: { equals: me(ctx) } }, limit: 1, ...server, req: ctx.req })
  const mine = found.docs[0]
  if (mine)
    await ctx.payload.update({ collection: 'racers', id: mine.id, data, ...server, req: ctx.req })
  else
    await ctx.payload.create({ collection: 'racers', data: { owner: me(ctx), colour: firstColour(me(ctx)), ...data }, ...server, req: ctx.req })
}

/** Their mates have to know who they are. Takes the name sent with the request, if there is one. */
export async function requireName(ctx: ActionContext, name: unknown) {
  if (name !== undefined)
    return saveMe(ctx, { name })
  const [driver] = await driversOf(ctx, [me(ctx)])
  if (!driver!.name)
    throw refuse('name-needed', 'Say who you are first, so your mates know it’s you.')
}
