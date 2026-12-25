import type { FamilyResponse, Gift, MineResponse, SplitResponse } from '@ld/mother-dough-core'
import type { GiftDoc } from '../family/data'
import { createInviteCode, defineAction, lockRows, serverNow } from '@ld/backend'
import { FAMILY, FIRST_LOOK, GIVING, HOUR, MINUTE, newJar, NO_BAKES } from '@ld/mother-dough-core'
import { date, idOf, isNameShown, keptStarter, me, myKeeper, refuse, requireKeeper, table, time } from '../family/data'
import { reportName, requireName, standingOf } from '../family/names'
import { takePiece } from '../family/pieces'
import { columnsOf, dayThere, requireRecord } from '../family/records'
import { readFamily } from '../family/tree'

// Everything a player's phone asks of the server. Feeding, baking and the fridge happen on the phone, and only a copy
// of the jar comes here. What two people have to agree on happens here: who has which piece, and whose it came from.

const looking = { idempotent: false, rateLimit: { limit: 60, windowMs: MINUTE } }
const changing = { rateLimit: { limit: 30, windowMs: HOUR } }

const giftOf = ({ code, sentAt, shelfAt }: GiftDoc): Gift => ({ code, sentAt: time(sentAt), shelfAt: time(shelfAt) })

/** The caller's own starter, for a phone that has lost its save. */
export const mineAction = defineAction({
  path: '/game/mine',
  ...looking,
  handler: async ({ req }) => {
    const keeper = await myKeeper(req)
    return { body: { mine: keeper ? await keptStarter(req, keeper) : null } satisfies MineResponse }
  },
})

/** Takes a piece home, from a link or from the orphans' shelf, and names it. One each. */
export const takeHomeAction = defineAction({
  path: '/game/take-home',
  ...changing,
  handler: async ({ req, body }) => {
    const now = serverNow(req)
    const name = requireName(body.name)
    // One at a time for each player, so two taps can't bring home two.
    await lockRows(req, 'users', 'id', me(req))
    if (await myKeeper(req))
      throw refuse('one-each', 'You’ve already got one. One jar each.', 409)
    const starter = await takePiece(req, body.ref, now)
    const record = { jar: newJar(now, dayThere(body.day, now)), lastFedAt: now, feeds: 0, bakes: NO_BAKES, look: FIRST_LOOK, town: null }
    const keeper = await table(req, 'keepers').create({ owner: me(req), starter: starter.id, name, nameStatus: 'fine', reports: 0, homeAt: date(now), ...columnsOf(record) })
    return { status: 201, body: { mine: await keptStarter(req, keeper) } satisfies MineResponse }
  },
})

/** Keeps a copy of the jar as it is now. */
export const saveJarAction = defineAction({
  path: '/game/jar',
  rateLimit: { limit: 120, windowMs: HOUR },
  handler: async ({ req, body }) => {
    const keeper = await requireKeeper(req)
    await table(req, 'keepers').change(keeper.id, columnsOf(requireRecord(body.record, serverNow(req))))
    return { body: { isSaved: true } }
  },
})

/**
 * Splits him. The server's clock says whether it has been long enough since the last time, so putting a phone's clock
 * on makes no extra pieces.
 */
export const splitAction = defineAction({
  path: '/game/split',
  ...changing,
  handler: async ({ req, body }) => {
    const now = serverNow(req)
    await lockRows(req, 'users', 'id', me(req))
    const keeper = await requireKeeper(req)
    if (now - time(keeper.lastSplitAt ?? keeper.homeAt) < GIVING.betweenSplits)
      throw refuse('too-soon', 'He’s only just been split. Let him get his breath back.', 409)
    const code = await createInviteCode(req, { collection: 'gifts', field: 'code', length: GIVING.codeLength })
    const gift = await table(req, 'gifts').create({
      from: idOf(keeper.starter),
      code,
      sentAt: date(now),
      shelfAt: date(body.to === 'shelf' ? now : now + GIVING.untilTheShelf),
    })
    await table(req, 'keepers').change(keeper.id, { lastSplitAt: date(now) })
    return { status: 201, body: { gift: giftOf(gift) } satisfies SplitResponse }
  },
})

/** The caller's whole family. Nobody can ask for one they aren't in. */
export const familyAction = defineAction({
  path: '/game/family',
  ...looking,
  handler: async ({ req }) => {
    const keeper = await requireKeeper(req)
    const mine = idOf(keeper.starter)
    const { founder } = (await table(req, 'starters').first({ id: { equals: mine } }))!
    const waiting = await table(req, 'gifts').find({ and: [{ from: { equals: mine } }, { openedAt: { exists: false } }] }, { limit: FAMILY.mostShown, sort: 'sentAt' })
    return { body: { mine: String(mine), isNameHidden: !isNameShown(keeper), ...await readFamily(req, { starter: mine, founder, now: serverNow(req) }), waiting: waiting.map(giftOf) } satisfies FamilyResponse }
  },
})

export const renameAction = defineAction({
  path: '/game/rename',
  ...changing,
  handler: async ({ req, body }) => {
    const name = requireName(body.name)
    const keeper = await requireKeeper(req)
    const renamed = await table(req, 'keepers').change(keeper.id, { name, ...await standingOf(req, keeper, idOf(keeper.starter), name) })
    return { body: { mine: await keptStarter(req, renamed) } satisfies MineResponse }
  },
})

/** Reports the name on a jar in the caller's own family. */
export const reportAction = defineAction({
  path: '/game/report',
  ...changing,
  handler: async ({ req, body }) => {
    const mine = await requireKeeper(req)
    const starters = table(req, 'starters')
    const [own, reported] = [await starters.first({ id: { equals: idOf(mine.starter) } }), await starters.first({ id: { equals: Number(body.starter) || 0 } })]
    // The same answer whether he is in another family or was never there.
    if (!reported || reported.founder !== own?.founder || reported.id === own.id)
      throw refuse('not-family', 'He’s not in your family.', 404)
    await lockRows(req, 'keepers', 'starter_id', reported.id)
    const keeper = await table(req, 'keepers').first({ starter: { equals: reported.id } })
    if (keeper)
      await reportName(req, { reporter: me(req), keeper, starter: reported.id })
    return { body: { isReported: true } }
  },
})

export const gameActions = [mineAction, takeHomeAction, saveJarAction, splitAction, familyAction, renameAction, reportAction]
