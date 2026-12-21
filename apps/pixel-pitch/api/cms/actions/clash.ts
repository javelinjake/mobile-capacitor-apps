import type { AnyTaps, CrewGo, MatchResult } from '@ld/pixel-pitch-core'
import { defineAction, serverNow } from '@ld/backend'
import { arcadeClosesAt, claimClashChest, clashCabinet, clashGoSeed, clashResult, crewWeek, crewWeekday, finishClashGo, goCounts, goStart, memberDuels, OPEN_GO, startClashGo, treasuryLevel } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { clashStatus, clashWeek, clashWeekOf, selfIn } from '../crew/clash'
import { crewSelf, findCrew, refuse, relId } from '../crew/crew-data'
import { loadGame } from '../game/load'
import { flowContext, mutateClub } from '../game/mutate-club'

// The Crew Clash: what the crew page shows, the arcade-day go, and the chest at full time. The go and the chest change
// the club, so they run through `mutateClub`; the Clash records are written in the same transaction, the pair's home
// record locked first. A go is recorded the moment it starts (`goStart`, `CrewGo`): leaving it is not a second try.

const writes = { rateLimit: { limit: 30, windowMs: 60_000 } }

/** The caller's crew, or a refusal: the Clash is a crew game. */
function crewIdOf(active: { crew: unknown } | null): number {
  if (!active)
    throw refuse('crew-none', 'Join a crew to play the Crew Clash.')
  return relId(active.crew as never) as number
}

type Goes = Record<string, Record<string, CrewGo>>

export const clashViewAction = defineAction({
  path: '/crew/clash',
  idempotent: false,
  rateLimit: { limit: 120, windowMs: 60_000 },
  handler: async (ctx) => {
    const game = await loadGame(ctx.payload)
    const now = serverNow(ctx.req)
    const self = await crewSelf(ctx, game, now)
    return { body: await clashStatus(ctx, ctx.user.id, crewIdOf(self.active), game, now) }
  },
})

export const startClashGoAction = defineAction({
  path: '/crew/clash/start',
  ...writes,
  handler: async ctx => ({
    body: await mutateClub(ctx, async (input) => {
      const self = await crewSelf(ctx, input.game, input.now)
      const week = await clashWeek(ctx, crewIdOf(self.active), input.game, input.now)
      if (!week)
        throw refuse('clash-none', 'Your crew has no Clash this week.')
      const weekday = crewWeekday(input.now, input.game.config)
      const member = String(self.active!.id)
      const goes = (week.own.goes ?? {}) as Goes
      const go = goes[weekday]?.[member]
      const start = goStart(go, input.state.ticket, clashGoSeed(week.record.key, week.record.week, weekday, clashCabinet(week.record.week, weekday)))
      if (start === 'played')
        throw refuse('clash-played', go?.open ? 'You started today\'s go and left it, so it counts 0.' : 'You have had today\'s go. The next arcade day is on its way.')
      // Cut off by a crash: the same go, on the same ticket, played on straight away.
      if (start === 'resume')
        return { state: input.state }
      const started = startClashGo(flowContext(input), week.record.key, week.record.week)
      await ctx.payload.update({ collection: 'clashes', id: week.own.id, data: { goes: { ...goes, [weekday]: { ...goes[weekday], [member]: OPEN_GO } } }, depth: 0, overrideAccess: true, req: ctx.req })
      return started
    }),
  }),
})

export const finishClashGoAction = defineAction({
  path: '/crew/clash/finish',
  ...writes,
  handler: async (ctx) => {
    const taps = ctx.body.taps
    if (!Array.isArray(taps))
      throw new APIError('Send taps: what the game recorded.', 400)
    const response = await mutateClub(ctx, input => finishClashGo(flowContext(input), taps as AnyTaps))
    // Into the crew's day, if the go began before it closed and is still open.
    const game = await loadGame(ctx.payload)
    const self = await crewSelf(ctx, game, response.now)
    let counted = false
    if (self.active) {
      const week = await clashWeek(ctx, crewIdOf(self.active), game, response.now)
      const member = String(self.active.id)
      const goes = (week?.own.goes ?? {}) as Goes
      if (week && week.record.week === response.week && response.startedAt < arcadeClosesAt(response.week, response.weekday, game.config) && goes[response.weekday]?.[member]?.open) {
        const day = { ...goes[response.weekday], [member]: response.go }
        await ctx.payload.update({ collection: 'clashes', id: week.own.id, data: { goes: { ...goes, [response.weekday]: day } }, depth: 0, overrideAccess: true, req: ctx.req })
        counted = goCounts(response.go)
      }
    }
    return { body: { ...response, counted } }
  },
})

export const claimClashChestAction = defineAction({
  path: '/crew/clash/claim',
  ...writes,
  handler: async (ctx) => {
    const week = Number(ctx.body.week)
    if (!Number.isInteger(week))
      throw new APIError('Send week: the Clash week the chest is for.', 400)
    let rowId: number | null = null
    let claimed: string[] = []
    const response = await mutateClub(ctx, async (input) => {
      const self = await crewSelf(ctx, input.game, input.now)
      const crewId = crewIdOf(self.active)
      if (week > crewWeek(input.now, input.game.config))
        throw refuse('clash-no-chest', 'There is no chest for that week.')
      const clash = await clashWeekOf(ctx, crewId, week, input.game, input.now)
      const result: MatchResult | null = clash ? clashResult(clash.record, clash.side, input.now, input.game.config) : null
      if (!clash || !result)
        throw refuse('clash-no-chest', 'The chest opens at full time on Sunday.')
      const mine = memberDuels(clash.record, clash.side, (await selfIn(ctx, ctx.user.id, crewId)).ids)
      if (mine.played === 0)
        throw refuse('clash-no-chest', 'The chest is for the members who played a duel this week.')
      claimed = (clash.own.claimed ?? []) as string[]
      if (claimed.includes(String(ctx.user.id)))
        throw refuse('clash-claimed', 'You have taken this chest.')
      rowId = clash.own.id
      const crew = await findCrew(ctx, crewId)
      return claimClashChest(flowContext(input), result, clash.record.step, mine.wins, week, treasuryLevel(crew?.treasury ?? 0, input.game.config).chestBonus)
    })
    await ctx.payload.update({ collection: 'clashes', id: rowId!, data: { claimed: [...claimed, String(ctx.user.id)] }, depth: 0, overrideAccess: true, req: ctx.req })
    return { body: response }
  },
})

export const clashActions = [clashViewAction, startClashGoAction, finishClashGoAction, claimClashChestAction]
