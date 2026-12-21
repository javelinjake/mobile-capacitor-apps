import { assertBulk, defineAction, lockRows, serverNow } from '@ld/backend'
import { isReportReason } from '@ld/pixel-pitch-core'
import { crewSelf, crewStatus, findCrew, isGuest, membersOf, refuse, relId } from '../crew/crew-data'
import { loadGame } from '../game/load'
import { findClub } from '../game/mutate-club'

// What strangers in a crew can say to each other, and what they can do about each other. There is no chat: the crew
// wall takes only the config's set messages. A report goes to the admins in the Payload admin, never to the crew.

export const shoutAction = defineAction({
  path: '/crew/shout',
  rateLimit: { limit: 20, windowMs: 3_600_000 },
  handler: async (ctx) => {
    const game = await loadGame(ctx.payload)
    const now = serverNow(ctx.req)
    const { crews } = game.config
    const self = await crewSelf(ctx, game, now)
    if (!self.active)
      throw refuse('crew-none', 'You are not in a crew.')
    const shout = crews.shouts.find(entry => entry.id === ctx.body.shout)
    if (!shout)
      throw refuse('crew-shout', 'Pick one of the messages.')
    const crewId = relId(self.active.crew as never) as number
    await lockRows(ctx.req, 'crews', 'id', crewId)
    const last = await ctx.payload.find({ collection: 'crew-shouts', where: { member: { equals: self.active.id } }, sort: '-at', limit: 1, depth: 0, overrideAccess: true, req: ctx.req })
    if (last.docs[0] && now - Date.parse(last.docs[0].at) < crews.shoutGapMinutes * 60_000)
      throw refuse('crew-shout-wait', `One message every ${crews.shoutGapMinutes} minutes. Give the others a turn.`)
    await ctx.payload.create({ collection: 'crew-shouts', data: { crew: crewId, member: self.active.id, clubName: self.club?.name ?? 'A club', shout: shout.id, at: new Date(now).toISOString() }, depth: 0, overrideAccess: true, req: ctx.req })
    // The wall keeps its newest messages.
    const old = await ctx.payload.find({ collection: 'crew-shouts', where: { crew: { equals: crewId } }, sort: '-at', limit: 200, page: 1, depth: 0, overrideAccess: true, req: ctx.req })
    const extra = old.docs.slice(crews.wallSize).map(doc => doc.id)
    if (extra.length > 0)
      assertBulk(await ctx.payload.delete({ collection: 'crew-shouts', where: { id: { in: extra } }, overrideAccess: true, req: ctx.req }), 'Clearing old shouts')
    return { body: await crewStatus(ctx, game, now) }
  },
})

export const reportAction = defineAction({
  path: '/crew/report',
  rateLimit: { limit: 10, windowMs: 3_600_000 },
  handler: async (ctx) => {
    if (isGuest(ctx) || !(await findClub(ctx)))
      throw refuse('crew-report', 'Sign up to report a crew.')
    const reason = ctx.body.reason
    if (!isReportReason(reason))
      throw refuse('crew-report', 'Pick what the report is about.')
    const crew = await findCrew(ctx, Number(ctx.body.crewId))
    if (!crew)
      throw refuse('crew-missing', 'That crew is not there any more.')
    let member: { id: number, clubName: string } | null = null
    if (ctx.body.memberId !== undefined && ctx.body.memberId !== null) {
      const row = (await membersOf(ctx, crew.id)).find(entry => String(entry.id) === String(ctx.body.memberId))
      if (!row)
        throw refuse('crew-row', 'They are not in that crew.')
      const club = await ctx.payload.find({ collection: 'clubs', where: { owner: { equals: relId(row.owner as never) } }, limit: 1, depth: 0, overrideAccess: true, req: ctx.req })
      member = { id: row.id, clubName: club.docs[0]?.name ?? 'A club' }
    }
    const note = typeof ctx.body.note === 'string' ? ctx.body.note.trim().slice(0, 300) : ''
    // The same report again, still open, is the one already made.
    const same = await ctx.payload.find({
      collection: 'crew-reports',
      where: { and: [{ owner: { equals: ctx.user.id } }, { crew: { equals: crew.id } }, { reason: { equals: reason } }, { status: { equals: 'open' } }, member ? { member: { equals: member.id } } : { member: { exists: false } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req: ctx.req,
    })
    if (same.docs.length === 0)
      await ctx.payload.create({ collection: 'crew-reports', data: { owner: Number(ctx.user.id), crew: crew.id, crewName: crew.name, reason, member: member?.id ?? null, clubName: member?.clubName ?? null, note, status: 'open' }, depth: 0, overrideAccess: true, req: ctx.req })
    return { body: { reported: true } }
  },
})

export const crewWallActions = [shoutAction, reportAction]
