import type { ActionContext } from '@ld/backend'
import type { TrialGo, TrialRow, TrialTable } from '@ld/thatll-do-core'
import type { PayloadRequest } from 'payload'
import { activeMemberships, findAll, lockName, lockRows, memberOf, serverNow, toPayloadId } from '@ld/backend'
import { bestGo, placeRows, trialWeekOf, winnersOf } from '@ld/thatll-do-core'
import { addDays, dayKey, dayStart, UK_CLOCK } from '@ld/utils/date/local-time'
import { TABLE_GROUP } from '../collections/trial'

const all = { depth: 0, overrideAccess: true } as const

interface Table { id: number, code: string }
interface Place { id: number, owner: number | { id: number }, name: string, table: number | { id: number }, joinedAt: string, leftAt?: string | null, settledTo: string }
interface StoredGo extends TrialGo { owner: number | { id: number }, week: string }

const idOf = (value: number | { id: number }) => typeof value === 'object' ? value.id : value

export const me = (ctx: ActionContext) => Number(toPayloadId(ctx.payload, ctx.user.id))

/** The trial that is on at the server's time. Weeks turn over at midnight on Monday in the UK. */
export function weekAt(now: number): string {
  return trialWeekOf(dayKey(now, UK_CLOCK))
}

/** A phone that was offline on Sunday night has all of Monday to send its goes in. The winner is counted after that. */
export function canStillSend(week: string, now: number): boolean {
  const thisWeek = weekAt(now)
  return week === thisWeek || (week === addDays(thisWeek, -7) && !isOver(week, now))
}

function isOver(week: string, now: number): boolean {
  return now >= dayStart(addDays(week, 8), UK_CLOCK)
}

export async function myPlace(ctx: ActionContext): Promise<Place | undefined> {
  const found = await ctx.payload.find({ collection: 'trial-places', where: { and: [{ owner: { equals: me(ctx) } }, { leftAt: { exists: false } }] }, ...all, limit: 1, req: ctx.req })
  return found.docs[0] as unknown as Place | undefined
}

async function tableById(req: PayloadRequest, id: number): Promise<Table> {
  return await req.payload.findByID({ collection: 'trial-tables', id, ...all, req }) as unknown as Table
}

async function goesIn(req: PayloadRequest, owners: number[], weeks: string[]): Promise<StoredGo[]> {
  if (owners.length === 0 || weeks.length === 0)
    return []
  return await findAll(req.payload, { collection: 'trial-goes', where: { and: [{ owner: { in: owners } }, { week: { in: weeks } }] }, ...all, req }) as unknown as StoredGo[]
}

function rowsOf(places: Place[], goes: StoredGo[], week: string): TrialRow[] {
  return places.map((place) => {
    const owner = idOf(place.owner)
    const best = bestGo(goes.filter(go => go.week === week && idOf(go.owner) === owner))
    return { id: String(owner), name: place.name, ...(best ? { best: { seconds: best.seconds, lost: best.lost } } : {}) }
  })
}

/** When a week's trial ends: the first moment of the Monday after. */
const endOf = (week: string) => dayStart(addDays(week, 7), UK_CLOCK)

const isThereAtEnd = (place: Place, week: string) => Date.parse(place.joinedAt) < endOf(week) && (!place.leftAt || Date.parse(place.leftAt) >= endOf(week))

/**
 * Counts the trials they have won since they last looked, so nothing has to run at midnight. Everyone's own wins are
 * counted when they look themselves. Only people who were on the table when the week ended are in it.
 */
async function settle(ctx: ActionContext, now: number) {
  // Two looks at once must not count a week twice: the second waits here, and finds it done.
  await lockName(ctx.req, `trial-wins:${me(ctx)}`)
  const mine = await findAll(ctx.payload, { collection: 'trial-places', where: { owner: { equals: me(ctx) } }, ...all, req: ctx.req }) as unknown as Place[]
  for (const place of mine) {
    const weeks: string[] = []
    let next = place.settledTo
    for (; isOver(next, now) && isThereAtEnd(place, next); next = addDays(next, 7))
      weeks.push(next)
    if (weeks.length === 0)
      continue

    const places = await findAll(ctx.payload, { collection: 'trial-places', where: { table: { equals: idOf(place.table) } }, ...all, req: ctx.req }) as unknown as Place[]
    const goes = await goesIn(ctx.req, [...new Set(places.map(other => idOf(other.owner)))], weeks)
    for (const week of weeks) {
      const rows = rowsOf(places.filter(other => isThereAtEnd(other, week)), goes, week)
      if (winnersOf(rows).includes(String(me(ctx))))
        await ctx.payload.create({ collection: 'trial-wins', data: { owner: me(ctx), week }, ...all, req: ctx.req })
    }
    await ctx.payload.update({ collection: 'trial-places', id: place.id, data: { settledTo: next }, ...all, req: ctx.req })
  }
}

/** Everything the trial screen shows: the answer to every `/trial` action. */
export async function tableBody(ctx: ActionContext): Promise<TrialTable> {
  const now = serverNow(ctx.req)
  const week = weekAt(now)
  await settle(ctx, now)
  const mine = await myPlace(ctx)
  const tableId = mine && idOf(mine.table)
  const wins = await findAll(ctx.payload, { collection: 'trial-wins', where: { owner: { equals: me(ctx) } }, sort: 'week', ...all, req: ctx.req })
  const won = wins.map(win => win.week)
  if (!tableId)
    return { now, week, table: null, won }

  const places = await activeMemberships(ctx.req, TABLE_GROUP, tableId) as unknown as Place[]
  const goes = await goesIn(ctx.req, places.map(place => idOf(place.owner)), [week])
  const { code } = await tableById(ctx.req, tableId)
  return { now, week, table: { code, rows: placeRows(rowsOf(places, goes, week)).map(row => ({ ...row, isYou: row.id === String(me(ctx)) })) }, won }
}

/** The last one off a table closes it, so an old code cannot bring it back. Its row is locked against anyone joining. */
export async function closeIfEmpty(req: PayloadRequest, tableId: number, now: number, leaving?: number | string) {
  await lockRows(req, 'trial_tables', 'id', tableId)
  const left = await activeMemberships(req, TABLE_GROUP, tableId)
  if (left.every(row => String(memberOf(row)) === String(leaving)))
    await req.payload.update({ collection: 'trial-tables', id: tableId, data: { closedAt: new Date(now).toISOString() }, ...all, req })
}
