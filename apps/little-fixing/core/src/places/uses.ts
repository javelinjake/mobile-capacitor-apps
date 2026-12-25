import type { Use } from './types'

/** Things that turn up in most places, said once. */

const part = (id: string): Use => ({ kind: 'part', part: id })
export const parts = (...ids: string[]) => Object.fromEntries(ids.map(id => [id, part(id)]))
export const slots = (from: number, to: number) => Object.fromEntries(Array.from({ length: to - from }, (_, index) => [`printer-${from + index}`, { kind: 'printer', slot: from + index } satisfies Use]))
export const cat: Record<string, Use> = { cat: { kind: 'look', label: 'Say hello', says: ['The cat has all of its parts.'] } }
export const by = (...ids: string[]) => ids.map(id => `by-${id}`)
export const tram: Record<string, Use> = { 'tram-stop': { kind: 'tram-stop' } }
