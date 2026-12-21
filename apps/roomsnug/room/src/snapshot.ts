import type { HostState } from '@ld/roomsnug-core'
import { upgradeRoom } from '@ld/roomsnug-core'

/**
 * Saving and loading a room. The room is one JSON text, split into parts because one stored value has a size limit
 * and a room at the end of a long Doodle Relay holds dozens of drawings.
 */

/** The part of Durable Object storage this needs. The tests pass a Map. */
export interface KeyValue {
  get: <T = unknown>(key: string) => T | undefined
  put: <T>(key: string, value: T) => void
  delete: (key: string) => boolean
}

const PARTS = 'room:parts'
const part = (index: number) => `room:${index}`

export function saveState(kv: KeyValue, state: HostState, partChars: number) {
  const json = JSON.stringify(state)
  const count = Math.max(1, Math.ceil(json.length / partChars))
  const before = kv.get<number>(PARTS) ?? 0
  for (let index = 0; index < count; index++)
    kv.put(part(index), json.slice(index * partChars, (index + 1) * partChars))
  for (let index = count; index < before; index++)
    kv.delete(part(index))
  if (count !== before)
    kv.put(PARTS, count)
}

/** The saved room. Null when there is none, which is what "no such room" means. Reads only: it never writes. */
export function loadState(kv: KeyValue): HostState | null {
  const count = kv.get<number>(PARTS)
  if (!count)
    return null
  let json = ''
  for (let index = 0; index < count; index++) {
    const text = kv.get<string>(part(index))
    if (text === undefined)
      return null
    json += text
  }
  // A room saved by an older build gets what newer builds added, so an update during a game does not break it.
  const saved = JSON.parse(json) as HostState
  return { ...saved, room: upgradeRoom(saved.room) }
}
