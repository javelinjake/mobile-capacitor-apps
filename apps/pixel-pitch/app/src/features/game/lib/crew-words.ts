import type { CrewGo, CrewJoinMode, CrewRole } from '@ld/pixel-pitch-core'

export const JOIN_MODE_LABEL: Record<CrewJoinMode, string> = { open: 'Open', request: 'By request', invite: 'Invite only' }
export const JOIN_MODE_HINT: Record<CrewJoinMode, string> = {
  open: 'Anyone with crews open can join straight away.',
  request: 'Players ask to join; the leader or an officer says yes.',
  invite: 'Only players with the invite code can join.',
}
export const ROLE_LABEL: Record<CrewRole, string> = { leader: 'Leader', officer: 'Officer', member: 'Member' }

/**
 * "Monday 7 December", in the phone's own time like every other crew time, for when a player may join a crew again:
 * the crew week's Monday, 00:00 UK time, which in summer is still Sunday in UTC.
 */
export function dayWords(at: number) {
  return new Date(at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}

/** A crew arcade go in words: "18 of 27", or why it counts 0 (left part-way, too slow to finish, or held for a check). */
export function goWords(go: CrewGo) {
  if (go.open)
    return 'You started your go and left it, so it counts 0.'
  if (go.held === 'late')
    return `${go.score} of ${go.max}, but it ended long after it began, so it counts 0. Play a go straight through.`
  if (go.held)
    return `${go.score} of ${go.max}, held for a check: it counts 0 unless it is cleared.`
  return `${go.score} of ${go.max}`
}

/** "Saturday 19:00", in the phone's own time. */
export function kickoffWords(at: number) {
  return new Date(at).toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' })
}

/** "2d 4h", "3h 10m", "5m": how long until a moment. */
export function untilWords(ms: number) {
  const minutes = Math.max(0, Math.round(ms / 60_000))
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  if (days > 0)
    return `${days}d ${hours}h`
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`
}
