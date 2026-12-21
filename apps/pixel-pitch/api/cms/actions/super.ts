import type { AnyTaps, SuperLine } from '@ld/pixel-pitch-core'
import { defineAction, serverNow } from '@ld/backend'
import { claimSuperChest, finishSuperGo, goCounts, goStart, OPEN_GO, startSuperGo, superGoSeed, superSchedule, superStanding, treasuryLevel } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { crewSelf, findCrew, refuse } from '../crew/crew-data'
import { goOf, requireCrewId, superView, superWeek } from '../crew/super'
import { loadGame } from '../game/load'
import { flowContext, mutateClub } from '../game/mutate-club'

// The Super Computer Clash: what the crew page shows, each member's one arcade go of the week, and the chest for
// beating it. The go and the chest change the club (a ticket, rewards), so they run through `mutateClub`; the crew's
// week record is written in the same transaction, with the crew's row locked. A go is recorded the moment it starts
// (`goStart`, `CrewGo`): leaving it and starting again is not a second try.

const writes = { rateLimit: { limit: 30, windowMs: 60_000 } }

export const superViewAction = defineAction({
  path: '/crew/super',
  idempotent: false,
  rateLimit: { limit: 120, windowMs: 60_000 },
  handler: async (ctx) => {
    const game = await loadGame(ctx.payload)
    const now = serverNow(ctx.req)
    const self = await crewSelf(ctx, game, now)
    return { body: await superView(ctx, requireCrewId(self.active), game, now) }
  },
})

export const startSuperGoAction = defineAction({
  path: '/crew/super/start',
  ...writes,
  handler: async ctx => ({
    body: await mutateClub(ctx, async (input) => {
      const self = await crewSelf(ctx, input.game, input.now)
      const crewId = requireCrewId(self.active)
      const { row, sc } = await superWeek(ctx, crewId, input.game, input.now)
      const go = goOf(row, ctx.user.id)
      const start = goStart(go, input.state.ticket, superGoSeed(row.week, sc.cabinet))
      if (start === 'played')
        throw refuse('super-played', go?.open ? 'You started your go and left it, so it counts 0 this week.' : 'You have had your go this week. Your score counts on Saturday.')
      // Cut off by a crash: the same go, on the same ticket, played on straight away.
      if (start === 'resume')
        return { state: input.state }
      if (superStanding(0, Date.parse(self.active!.since), sc, input.game.config).late)
        throw refuse('super-late', 'You joined on Friday or later, so you play from next week.')
      const started = startSuperGo(flowContext(input), sc)
      await ctx.payload.update({ collection: 'super-games', id: row.id, data: { arcade: { ...(row.arcade as object), [String(ctx.user.id)]: OPEN_GO } }, depth: 0, overrideAccess: true, req: ctx.req })
      return started
    }),
  }),
})

export const finishSuperGoAction = defineAction({
  path: '/crew/super/finish',
  ...writes,
  handler: async (ctx) => {
    const taps = ctx.body.taps
    if (!Array.isArray(taps))
      throw new APIError('Send taps: what the game recorded.', 400)
    const response = await mutateClub(ctx, input => finishSuperGo(flowContext(input), taps as AnyTaps))
    // Into the crew's week, if it is the week the go was for, the go began before kick-off and is still open.
    const game = await loadGame(ctx.payload)
    const self = await crewSelf(ctx, game, response.now)
    let counted = false
    if (self.active) {
      const { row } = await superWeek(ctx, requireCrewId(self.active), game, response.now)
      const begun = response.startedAt < superSchedule(row.week, game.config).kickoffAt
      if (row.week === response.week && row.status === 'open' && begun && goOf(row, ctx.user.id)?.open) {
        await ctx.payload.update({ collection: 'super-games', id: row.id, data: { arcade: { ...(row.arcade as object), [String(ctx.user.id)]: response.go } }, depth: 0, overrideAccess: true, req: ctx.req })
        counted = goCounts(response.go)
      }
    }
    return { body: { ...response, counted } }
  },
})

export const claimSuperChestAction = defineAction({
  path: '/crew/super/claim',
  ...writes,
  handler: async (ctx) => {
    const week = Number(ctx.body.week)
    if (!Number.isInteger(week))
      throw new APIError('Send week: the Super Computer week the chest is for.', 400)
    let rowId: number | null = null
    let claimed: string[] = []
    const response = await mutateClub(ctx, async (input) => {
      const self = await crewSelf(ctx, input.game, input.now)
      const crewId = requireCrewId(self.active)
      // Settles the week if it is due, with the crew's row locked for the rest of the claim.
      await superWeek(ctx, crewId, input.game, input.now)
      const found = await ctx.payload.find({ collection: 'super-games', where: { and: [{ crew: { equals: crewId } }, { week: { equals: week } }] }, limit: 1, depth: 0, overrideAccess: true, req: ctx.req })
      const row = found.docs[0]
      if (!row || row.status !== 'settled' || !row.beaten)
        throw refuse('super-no-chest', 'There is no chest for that week.')
      const line = ((row.lines ?? []) as SuperLine[]).find(entry => entry.owner === String(ctx.user.id))
      if (!line?.qualified)
        throw refuse('super-no-chest', 'The chest is for the members who played. Reach the entry rating to share it next time.')
      claimed = (row.claimed ?? []) as string[]
      if (claimed.includes(String(ctx.user.id)))
        throw refuse('super-claimed', 'You have taken this chest.')
      rowId = row.id
      const crew = await findCrew(ctx, crewId)
      return claimSuperChest(flowContext(input), row.mark, row.week, treasuryLevel(crew?.treasury ?? 0, input.game.config).chestBonus)
    })
    await ctx.payload.update({ collection: 'super-games', id: rowId!, data: { claimed: [...claimed, String(ctx.user.id)] }, depth: 0, overrideAccess: true, req: ctx.req })
    return { body: response }
  },
})

export const superActions = [superViewAction, startSuperGoAction, finishSuperGoAction, claimSuperChestAction]
