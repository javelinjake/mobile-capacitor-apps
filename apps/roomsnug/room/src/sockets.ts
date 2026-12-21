/**
 * Sockets that are open but have not said hello yet, keyed by socket id, with the time each opened.
 *
 * Such a socket is nobody: the host cannot see it, so cannot remove it. Without a limit, anyone with a room's code
 * could open sockets until the room has no space and leave them there. So each one has a deadline to say hello, and
 * only so many may wait at once.
 */
export type Waiting = ReadonlyMap<string, number>

export interface HelloLimits {
  helloDeadlineMs: number
  maxUnnamedSockets: number
}

/** When the first waiting socket runs out of time. Null when none is waiting. */
export function helloDeadline(waiting: Waiting, limits: HelloLimits): number | null {
  let first: number | null = null
  for (const openedAt of waiting.values()) {
    if (first === null || openedAt < first)
      first = openedAt
  }
  return first === null ? null : first + limits.helloDeadlineMs
}

/** The sockets whose time to say hello is up. */
export function lateSockets(waiting: Waiting, now: number, limits: HelloLimits): string[] {
  return [...waiting].filter(([, openedAt]) => openedAt + limits.helloDeadlineMs <= now).map(([id]) => id).sort()
}

/**
 * The socket to close so a new one can wait, or null when there is space. The one that has waited longest goes: a
 * phone says hello as soon as its socket opens, so the oldest is the likeliest to be nobody. Refusing the new one
 * instead would let a few sockets, opened again every deadline, keep everyone else out.
 */
export function socketToMakeRoomFor(waiting: Waiting, limits: HelloLimits): string | null {
  if (waiting.size < limits.maxUnnamedSockets)
    return null
  let oldest: [string, number] | null = null
  for (const entry of waiting) {
    if (oldest === null || entry[1] < oldest[1])
      oldest = entry
  }
  return oldest?.[0] ?? null
}
