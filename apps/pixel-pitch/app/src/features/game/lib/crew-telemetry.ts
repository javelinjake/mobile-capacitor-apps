import type { ClashStatus, SuperView } from '@ld/pixel-pitch-core'
import type { QueryClient } from '@tanstack/react-query'
import { telemetry } from '@/lib/telemetry/telemetry'
import { crewKeys } from '../queries/use-crew'

// The crew events, each counted once for the thing it is about: a duel day's reveal and result, a week's entry
// rating. What has been counted is kept on the phone, newest 60, so reopening a screen does not count it again.

const KEY = 'pp-crew-counted'

function once(id: string, track: () => void) {
  let seen: string[] = []
  try {
    seen = JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]
  }
  catch {
    // A broken or missing list starts again.
  }
  if (seen.includes(id))
    return
  track()
  try {
    localStorage.setItem(KEY, JSON.stringify([...seen, id].slice(-60)))
  }
  catch {
    // Not kept: at worst it is counted again.
  }
}

/** Joining or leaving, seen as the player's crew changing between two looks at their status. */
export function trackCrewChange(before: string | null | undefined, after: string | null, members: number) {
  if (before === undefined || before === after)
    return
  if (after)
    telemetry.track('crew_joined', { members })
  else
    telemetry.track('crew_left', {})
}

/** The day's reveal opened, and the day's duel played, once each per day. */
export function trackClashView(status: ClashStatus | undefined) {
  const view = status?.current
  const today = view?.today
  if (!view || !today)
    return
  const day = `${view.week}:${today.weekday}`
  if (today.duels.some(duel => duel.lineup && !duel.played))
    once(`reveal:${day}`, () => telemetry.track('clash_reveal_opened', { kind: view.kind }))
  const played = today.duels.find(duel => duel.played)
  if (played?.played)
    once(`duel:${day}`, () => telemetry.track('clash_duel_played', { kind: view.kind, result: played.played!.result }))
}

/** A line-up saved between the reveal and kick-off: a reply to tonight's opponent. Once a day. */
export function trackClashReply(client: QueryClient, now: number) {
  const view = client.getQueryData<ClashStatus>(crewKeys.clash())?.current
  const today = view?.today
  if (!view || !today || now < today.revealAt || now >= today.kickoffAt)
    return
  once(`reply:${view.week}:${today.weekday}`, () => telemetry.track('clash_reply_changed', { kind: view.kind }))
}

/** The week the player's line-up first reaches the Super Computer's entry rating. */
export function trackSuperEntry(view: SuperView | undefined) {
  const week = view?.current
  if (week && !week.settled && week.members.find(member => member.self)?.in)
    once(`entry:${week.week}`, () => telemetry.track('super_entry_reached', { mark: week.mark }))
}
