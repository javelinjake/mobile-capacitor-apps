import type { FamilyResponse, Feed, JarRecord, KeptStarter, Piece } from '@ld/mother-dough-core'
import type { ApiResponse, Session } from './harness'
import { feed, HOUR } from '@ld/mother-dough-core'
import { call, guest } from './harness'

let keys = 0
/** Asks for something the way the app does: a new key for each thing asked. `at` is the server's clock. */
export function ask(session: Session, what: string, body: Record<string, unknown> = {}, { at, key = `key-${++keys}` }: { at?: number, key?: string } = {}): Promise<ApiResponse> {
  return session.post(`/api/game/${what}`, body, { headers: { 'idempotency-key': key, ...at ? { 'x-debug-now': String(at) } : {} } })
}

const looking = (at?: number) => ({ headers: at ? { 'x-debug-now': String(at) } : undefined })
/** What a link shows somebody who isn't anybody yet. */
export const lookAt = (code: string, at?: number): Promise<ApiResponse> => call('GET', `/api/game/piece/${code}`, looking(at))
export const orphan = async (at?: number): Promise<Piece> => (await call('GET', '/api/game/orphan', looking(at))).json

export const refusal = ({ status, json }: ApiResponse) => [status, json.errors?.[0]?.data?.code]

export interface Player { session: Session, mine: KeptStarter }

export async function takeHome(ref: string, name: string, at?: number): Promise<Player> {
  const session = await guest()
  const answer = await ask(session, 'take-home', { ref, name }, { at })
  if (answer.status !== 201)
    throw new Error(`${name} was not taken home: ${answer.status} ${JSON.stringify(answer.json)}`)
  return { session, mine: answer.json.mine }
}

/** Splits somebody's starter and has a new player take the piece home. */
export async function giveTo(giver: Player, name: string, at: number): Promise<Player> {
  return takeHome(await splitOff(giver, at), name, at)
}

export async function splitOff({ session }: Player, at: number, to: 'friend' | 'shelf' = 'friend'): Promise<string> {
  const answer = await ask(session, 'split', { to }, { at })
  if (answer.status !== 201)
    throw new Error(`Not split: ${answer.status} ${JSON.stringify(answer.json)}`)
  return answer.json.gift.code
}

export const family = async ({ session }: Player, at?: number): Promise<FamilyResponse> => (await ask(session, 'family', {}, { at })).json

/** His jar after a feed, as his phone would send it. */
export function fed({ record }: KeptStarter, now: number, amounts: Feed = { flour: 3, water: 4 }): JarRecord {
  return { ...record, jar: feed(record.jar, amounts, now, new Date(now).toISOString().slice(0, 10)), lastFedAt: now, feeds: record.feeds + 1 }
}

export const hours = (count: number) => Date.now() + count * HOUR
