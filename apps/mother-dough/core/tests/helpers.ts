import type { Jar, Relative, Starter } from '../src'
import { newJar } from '../src'

export const at = (text: string) => Date.parse(`${text}Z`)

/** Monday 7 September 2026, eight in the morning. */
export const MONDAY = '2026-09-07'
export const monday = at(`${MONDAY}T08:00`)

export function gerald(change: Partial<Starter> = {}): Starter {
  return { id: '42', name: 'Gerald', parent: '7', born: monday, ...newJar(monday, MONDAY), ...change }
}

export const jar = (change: Partial<Jar> = {}): Jar => ({ ...newJar(monday, MONDAY), ...change })

export function relative(id: string, parent: string | null, change: Partial<Relative> = {}): Relative {
  return { id, parent, generation: 1, name: `Jar ${id}`, born: monday + Number(id), town: null, look: 'red', living: true, isMine: false, ...change }
}
