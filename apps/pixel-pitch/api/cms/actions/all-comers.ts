import type { ActionContext } from '@ld/backend'
import type { AllComersBoardRow, AllComersRun, AllComersTie, AllComersView, CupOpponent, Fielded, FormationId, GameConfig, LineupSnapshot } from '@ld/pixel-pitch-core'
import type { PayloadRequest, Where } from 'payload'
import type { CupEntry } from '../../payload-types'
import type { GameInput } from '../game/mutate-club'
import { createHmac } from 'node:crypto'
import { defineAction, serverNow } from '@ld/backend'
import { allComersOpen, allComersReward, allComersRule, allComersSnapshot, allComersWeek, checkSeen, claimAllComers, cupStrength, enterAllComers, madeUpSide, playAllComersTie, publicOpponent, runDone, seenFrom, setAllComersLineup } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { loadGame } from '../game/load'
import { findClub, flowContext, mutateClub } from '../game/mutate-club'

// The All-Comers Cup: enter (for the fee), set the cup line-up (inside the week's rule), play the next tie, claim
// the reward, and the board. A club's week is a `cup-entries` row, written only here and only in the same transaction
// as the club. Each tie's opponent is drawn ahead of it (on entering, and after each tie), so the player can see who is
// next: the entry nearest in strength not met yet, with its line-up as it stood when drawn, or a made-up side when
// there is none. The tie is played against the side as drawn; the other club's run is not touched. Results are
// seeded with the server's secret.

const limits = { rateLimit: { limit: 30, windowMs: 60_000 } }
const BOARD_SIZE = 50

const toRun = (doc: CupEntry): AllComersRun => ({ week: doc.week, wins: doc.wins, losses: doc.losses, ties: doc.ties as AllComersTie[], claimed: Boolean(doc.claimed) })
/** The opponent drawn for a tie, as kept on the entry. `entryId` is the other club's entry, or null for a made-up side. */
interface Drawn { round: number, entryId: number | null, opponent: CupOpponent }
const drawnOf = (doc: CupEntry): Drawn | null => (doc.next && typeof doc.next === 'object' ? doc.next as unknown as Drawn : null)

const toSnapshot = (doc: CupEntry): LineupSnapshot => ({ formation: doc.formation as FormationId, players: doc.players as Array<Fielded | null>, names: doc.names as Array<string | null>, bonus: Number(doc.bonus) })

async function entryOf(req: PayloadRequest, owner: number | string, week: number): Promise<CupEntry | null> {
  const found = await req.payload.find({ collection: 'cup-entries', where: { and: [{ owner: { equals: owner } }, { week: { equals: week } }] }, limit: 1, depth: 0, overrideAccess: true, req })
  return found.docs[0] ?? null
}

/** The cup line-up's columns, from the club's state after an action. */
function lineupColumns(input: GameInput, state: GameInput['state']) {
  const snapshot = allComersSnapshot({ state, cards: input.cards, players: input.game.players, config: input.game.config })!
  return { formation: snapshot.formation, players: snapshot.players, names: snapshot.names, bonus: snapshot.bonus, strength: cupStrength(snapshot, input.game.config) }
}

export const enterAllComersAction = defineAction({
  path: '/cup/all-comers/enter',
  ...limits,
  handler: async ctx => ({
    body: await mutateClub(ctx, async (input) => {
      const result = enterAllComers(flowContext(input))
      const { club } = input
      const entry = await ctx.payload.create({
        collection: 'cup-entries',
        data: { owner: Number(ctx.user.id), week: result.extra!.week, clubName: club.name, crest: club.crest, kitPrimary: club.kitPrimary, kitSecondary: club.kitSecondary, ...lineupColumns(input, result.state), wins: 0, losses: 0, ties: [], met: [], claimed: false },
        depth: 0,
        overrideAccess: true,
        req: ctx.req,
      })
      // The first tie's opponent, drawn now so the cup page can show who it is.
      const next = await drawOpponent(ctx, entry, 1, input.club.id, input.game.config)
      await ctx.payload.update({ collection: 'cup-entries', id: entry.id, data: { next: next as unknown as Record<string, unknown> }, depth: 0, overrideAccess: true, req: ctx.req })
      return result
    }),
  }),
})

/** Body: `{ formation, lineup }`, card ids in slot order. It must meet the week's rule. */
export const allComersLineupAction = defineAction({
  path: '/cup/all-comers/lineup',
  ...limits,
  handler: async (ctx) => {
    const { formation, lineup } = ctx.body
    if (typeof formation !== 'string' || !Array.isArray(lineup) || lineup.some(id => id !== null && typeof id !== 'string'))
      throw new APIError('Send formation and lineup.', 400)
    return {
      body: await mutateClub(ctx, async (input) => {
        const result = setAllComersLineup(flowContext(input), formation, lineup as Array<string | null>)
        const entry = await entryOf(ctx.req, ctx.user.id, input.state.allComers!.week)
        if (entry)
          await ctx.payload.update({ collection: 'cup-entries', id: entry.id, data: lineupColumns(input, result.state), depth: 0, overrideAccess: true, req: ctx.req })
        return result
      }),
    }
  },
})

/**
 * The entry nearest in strength this week, other than the club's own and those it has met: the nearest at or above
 * it and the nearest below (two lookups on the `week, strength` index), and the closer of the two.
 */
async function opponentFor(ctx: ActionContext, entry: CupEntry): Promise<CupEntry | null> {
  const met = (entry.met as number[]) ?? []
  const strength = Number(entry.strength)
  const base: Where[] = [{ week: { equals: entry.week } }, { id: { not_in: [entry.id, ...met] } }]
  const nearest = (side: 'up' | 'down') => ctx.payload.find({
    collection: 'cup-entries',
    where: { and: [...base, { strength: side === 'up' ? { greater_than_equal: strength } : { less_than: strength } }] },
    sort: side === 'up' ? 'strength' : '-strength',
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req: ctx.req,
  })
  const [up, down] = await Promise.all([nearest('up'), nearest('down')])
  const candidates = [up.docs[0], down.docs[0]].filter((doc): doc is CupEntry => Boolean(doc))
  return candidates.sort((a, b) => Math.abs(Number(a.strength) - strength) - Math.abs(Number(b.strength) - strength))[0] ?? null
}

/** Draws the opponent for `round`: the nearest entry not met yet, as it stands now, or a made-up side. */
async function drawOpponent(ctx: ActionContext, entry: CupEntry, round: number, clubId: number | string, config: GameConfig): Promise<Drawn> {
  const other = await opponentFor(ctx, entry)
  const opponent: CupOpponent = other
    ? { name: other.clubName, rating: Math.round(Number(other.strength)), lineup: toSnapshot(other), club: { crest: Number(other.crest), kitPrimary: other.kitPrimary, kitSecondary: other.kitSecondary } }
    : madeUpSide(entry.week, clubId, round, Number(entry.strength), config)
  return { round, entryId: other?.id ?? null, opponent }
}

export const playAllComersAction = defineAction({
  path: '/cup/all-comers/play',
  ...limits,
  handler: async ctx => ({
    body: await mutateClub(ctx, async (input) => {
      const { config } = input.game
      const week = allComersWeek(input.now, config)
      const entry = await entryOf(ctx.req, ctx.user.id, week)
      if (!entry || input.state.allComers?.week !== week)
        throw new APIError('Enter this week\'s All-Comers Cup first.', 400, { code: 'cup-not-entered' }, true)
      const run = toRun(entry)
      const round = run.ties.length + 1
      // `round`: the tie the manager saw, so a tie sent again after its answer was lost does not play the next one.
      checkSeen(round, seenFrom(ctx.body?.round, 'round'), 'That tie has been played. Here is your cup now.')
      // The side drawn for this round, as drawn. A made-up side drawn in a thin moment (the first entry of the week)
      // gives way to a club that has entered since; an entry from before draws were kept draws now.
      const stored = drawnOf(entry)
      const forRound = stored && stored.round === round ? stored : null
      let drawn: Drawn
      if (forRound && forRound.entryId !== null) {
        drawn = forRound
      }
      else {
        const fresh = await drawOpponent(ctx, entry, round, input.club.id, config)
        drawn = forRound && fresh.entryId === null ? forRound : fresh
      }
      const { opponent } = drawn
      const seed = createHmac('sha256', ctx.payload.secret).update(`all-comers:${week}:${entry.id}:${round}`).digest('hex')
      // The cup line-up as it is now, checked against the week's rule again (training since it was saved can break it).
      const played = playAllComersTie({ run, cup: flowContext(input), opponent, seed, now: input.now })
      const met = drawn.entryId !== null ? [...((entry.met as number[]) ?? []), drawn.entryId] : ((entry.met as number[]) ?? [])
      // The next tie's opponent, drawn now (with this one met), while the run goes on.
      const next = runDone(played.run, config) ? null : await drawOpponent(ctx, { ...entry, met }, round + 1, input.club.id, config)
      await ctx.payload.update({
        collection: 'cup-entries',
        id: entry.id,
        data: { ties: played.run.ties, wins: played.run.wins, losses: played.run.losses, met, next: next as unknown as Record<string, unknown> | null },
        depth: 0,
        overrideAccess: true,
        req: ctx.req,
      })
      // Only what the player may see of the other club: its look and its side, never its owner or entry.
      return { state: input.state, ties: [played.game], extra: { run: played.run, tie: played.tie, outcome: played.outcome, opponent: publicOpponent(opponent) } }
    }),
  }),
})

/** Body: `{ week }`. Pays a finished run's reward, or one from a week that has ended, once. */
export const claimAllComersAction = defineAction({
  path: '/cup/all-comers/claim',
  ...limits,
  handler: async (ctx) => {
    const week = Number(ctx.body.week)
    if (!Number.isInteger(week))
      throw new APIError('Send week.', 400)
    return {
      body: await mutateClub(ctx, async (input) => {
        const entry = await entryOf(ctx.req, ctx.user.id, week)
        if (!entry)
          throw new APIError('You did not play that week.', 400, { code: 'cup-not-entered' }, true)
        const result = claimAllComers(flowContext(input), toRun(entry))
        await ctx.payload.update({ collection: 'cup-entries', id: entry.id, data: { claimed: true }, depth: 0, overrideAccess: true, req: ctx.req })
        return result
      }),
    }
  },
})

/**
 * The week: its rule, the fee and rewards, the caller's run this week and an unclaimed one from last week, and the
 * board (most wins, then fewest defeats). Only public parts of other clubs.
 */
export const allComersViewAction = defineAction({
  path: '/cup/all-comers',
  idempotent: false,
  rateLimit: { limit: 120, windowMs: 60_000 },
  handler: async (ctx) => {
    const game = await loadGame(ctx.payload)
    const now = serverNow(ctx.req)
    const { config } = game
    const week = allComersWeek(now, config)
    const club = await findClub(ctx)
    const [mine, last] = await Promise.all([entryOf(ctx.req, ctx.user.id, week), entryOf(ctx.req, ctx.user.id, week - 1)])
    const top = await ctx.payload.find({ collection: 'cup-entries', where: { week: { equals: week } }, sort: ['-wins', 'losses', 'createdAt'], limit: BOARD_SIZE, depth: 0, overrideAccess: true, req: ctx.req })
    const me = Number(ctx.user.id)
    const board: AllComersBoardRow[] = top.docs.map((doc, index) => ({
      rank: index + 1,
      clubName: doc.clubName,
      crest: Number(doc.crest),
      kitPrimary: doc.kitPrimary,
      kitSecondary: doc.kitSecondary,
      wins: doc.wins,
      losses: doc.losses,
      you: (typeof doc.owner === 'object' ? doc.owner.id : doc.owner) === me,
    }))
    const body: AllComersView = {
      week,
      rule: allComersRule(week, config),
      open: club ? allComersOpen(club.state ? (club.state as { league: { tier: number } }).league.tier : 0, config) : false,
      fee: config.cups.allComers.fee,
      rewards: config.cups.allComers.rewards,
      run: mine ? toRun(mine) : null,
      next: mine && !runDone(toRun(mine), config) && drawnOf(mine) ? { round: drawnOf(mine)!.round, opponent: publicOpponent(drawnOf(mine)!.opponent) } : null,
      lastWeek: last && !last.claimed ? { ...toRun(last), reward: allComersReward(last.wins, config) } : null,
      board,
      now,
    }
    return { body }
  },
})

export const allComersActions = [allComersViewAction, enterAllComersAction, allComersLineupAction, playAllComersAction, claimAllComersAction]
