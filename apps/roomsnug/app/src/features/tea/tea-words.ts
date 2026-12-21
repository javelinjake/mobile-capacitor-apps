import type { TeaEvent } from '@ld/roomsnug-core'

export type TeaSign = TeaEvent['kind'] | 'bell'

/** What the road sign says, for the words beside it. */
export function signWords(sign: TeaSign, side: number): string {
  if (sign === 'bend')
    return side < 0 ? 'Bend to the left' : 'Bend to the right'
  return { pothole: 'Pothole!', brake: 'Braking!', bell: 'Ding! Request stop.' }[sign]
}

/**
 * The sign to show at a moment of the ride: whatever lands soonest within the warning time, or a bend still under
 * way. A jolt coming up wins over a bend already happening.
 */
export function signAt(route: readonly TeaEvent[], bellsAtMs: readonly number[], atMs: number, leadMs: number, holdMs: number): { sign: TeaSign, side: number } | null {
  const shown = [
    ...route.map(event => ({ sign: event.kind as TeaSign, side: Math.sign(event.force), atMs: event.atMs, endMs: event.atMs + Math.max(event.ms, holdMs) })),
    ...bellsAtMs.map(at => ({ sign: 'bell' as TeaSign, side: 1, atMs: at, endMs: at + holdMs })),
  ].filter(item => atMs >= item.atMs - leadMs && atMs < item.endMs)
  const latest = shown.sort((a, b) => b.atMs - a.atMs)[0]
  return latest ? { sign: latest.sign, side: latest.side } : null
}
