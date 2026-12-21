import type { ActionContext, FcmSender } from '@ld/backend'
import type { DayTotals, NotificationType, Signing } from '@ld/undisclosed-fee-core'
import type { Payload } from 'payload'
import type { Member } from '../leagues/data'
import { notifyUser } from '@ld/backend'
import { fillGaps, formatFee, rankDay } from '@ld/undisclosed-fee-core'
import { appName, edition } from '../edition'
import { leagueOf, leaguesByIds, membersOf, myMemberships, namesOf, totalsFor } from '../leagues/data'
import { me } from './play-store'

// Push about your mates, never about the app. `notifyUser` applies each player's switches, quiet hours, the daily cap
// and once-only keys; this file decides who hears what. A push that cannot go is dropped: the game record is the truth.

let sender: FcmSender | null | undefined

/** Integration tests only: send through this instead of Firebase. `undefined` puts Firebase back. */
export function setQuizPushSenderForTests(next: FcmSender | null | undefined) {
  sender = next
}

export interface Tell {
  userId: number | string
  type: NotificationType
  key: string
  body: string
  path: string
}

export async function tell(payload: Payload, message: Tell, now: number) {
  try {
    return await notifyUser(payload, {
      userId: message.userId,
      type: message.type,
      key: message.key,
      title: appName(),
      body: message.body,
      path: message.path,
      now,
      ...(sender !== undefined ? { sender } : {}),
    })
  }
  catch {
    return null
  }
}

const rare = (signing: Signing) => signing.band === 'free' || signing.band === 'steal'

/** After a player finishes the day: tell their leagues. Runs once the answer has committed (`ctx.afterCommit`). */
export async function afterFinish(ctx: ActionContext, input: { day: string, totalSpend: number, signings: Signing[], now: number }) {
  const { day, totalSpend, signings, now } = input
  const self = String(me(ctx))
  const myName = (await namesOf(ctx, [me(ctx)])).get(me(ctx))!
  const memberships = await myMemberships(ctx)
  const leagues = await leaguesByIds(ctx, memberships.map(leagueOf))
  const send = (message: Tell) => tell(ctx.payload, message, now)
  const words = edition().copy.push
  const rareSigning = signings.find(rare)

  for (const league of leagues) {
    const members: Member[] = await membersOf(ctx, league.id)
    if (members.length < 2)
      continue
    const totals = await totalsFor(ctx, members.map(m => m.userId), [day])
    const today = new Map<string, DayTotals>()
    for (const m of members) {
      const t = totals.get(m.userId)?.get(day)
      if (t)
        today.set(m.userId, t)
    }
    const finished = members.filter(m => today.get(m.userId)?.finished)
    const waiting = members.filter(m => !today.get(m.userId)?.finished)
    const path = `/leagues/${league.id}`

    if (finished.length === 1) {
      for (const mate of waiting)
        await send({ userId: mate.userId, type: 'mate-played', key: `mate-played:${day}`, body: fillGaps(words.matePlayed, { name: myName, fee: formatFee(totalSpend) }), path: '/today' })
    }
    if (rareSigning) {
      const what = rareSigning.band === 'free' ? words.teaserFree : words.teaserSteal
      for (const mate of waiting)
        await send({ userId: mate.userId, type: 'teaser', key: `teaser:${day}`, body: fillGaps(words.teaser, { name: myName, what, question: rareSigning.index + 1 }), path: '/today' })
    }
    if (waiting.length === 1 && finished.length >= 2)
      await send({ userId: waiting[0]!.userId, type: 'last-one-in', key: `last-one-in:${day}`, body: words.lastOneIn, path: '/today' })

    const table = rankDay(members, today)
    const before = rankDay(members.filter(m => m.userId !== self), today)
    const leader = table.find(entry => entry.rank === 1)
    const previous = before.find(entry => entry.rank === 1)
    if (leader?.userId === self && previous && previous.spend !== null && previous.spend > totalSpend)
      await send({ userId: previous.userId, type: 'knocked-off-top', key: `knocked:${day}:${league.id}`, body: fillGaps(words.knockedOffTop, { name: myName, fee: formatFee(previous.spend - totalSpend) }), path })

    if (waiting.length === 0) {
      const winners = table.filter(entry => entry.rank === 1).map(entry => entry.name)
      const big = [...table].sort((a, b) => (b.spend ?? 0) - (a.spend ?? 0))[0]!
      const body = fillGaps(big.rank !== 1 ? words.fullTimeSpent : words.fullTime, { winners: winners.join(' and '), verb: winners.length > 1 ? 'share' : 'wins', name: big.name, fee: formatFee(big.spend ?? 0) })
      for (const member of members)
        await send({ userId: member.userId, type: 'full-time', key: `full-time:${day}:${league.id}`, body, path: `${path}/reveal` })
    }
  }
}
