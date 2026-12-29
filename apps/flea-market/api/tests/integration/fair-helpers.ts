import type { Move, StallView } from '@ld/flea-market-core'
import type { ApiResponse, Session } from './harness'
import { canPair, lookAt, PLACES, playFair, RULES, writeMoves } from '@ld/flea-market-core'

/** The tests are all run on this Sunday, at dinner time. */
export const SUNDAY = '2027-01-10'
const dinnerTime = (date: string) => `${date}T12:30:00.000Z`

let keys = 0
interface Asked { key?: string, on?: string }

/** Asks for something the way the app does: a new key for each thing asked. `on` is the server’s date. */
export function ask(session: Session, what: string, body: Record<string, unknown> = {}, { key = `key-${++keys}`, on = SUNDAY }: Asked = {}): Promise<ApiResponse> {
  return session.post(`/api/fair/${what}`, { date: SUNDAY, ...body }, { headers: { 'idempotency-key': key, 'x-debug-now': dinnerTime(on) } })
}

/** Serves anybody who can be, at their first offer. If nobody can, makes something, and if there is nothing to make, gets one out. */
function nextMove({ here, board }: StallView): Move {
  const place = PLACES.find(index => here[index]?.readyAt != null)
  if (place !== undefined)
    return { kind: 'take', at: here[place]!.readyAt!, place }
  const pairOf = (from: number) => board.findIndex((held, to) => to > from && held && board[from] && canPair(board[from], held))
  const from = board.findIndex((_, index) => pairOf(index) >= 0)
  return from >= 0 ? { kind: 'put', from, to: pairOf(from) } : { kind: 'van' }
}

/** Plays a Sunday until this many people have been served, then packs up. */
export function playUntilSold(many: number, date = SUNDAY): Move[] {
  const moves: Move[] = []
  for (;;) {
    const day = playFair(date, moves)
    if (!day)
      throw new Error(`Nobody sells ${many} on ${date} without haggling.`)
    const stall = lookAt(day)
    if (stall.sold === many)
      return moves
    moves.push(nextMove(stall))
  }
}

export const sunday = (moves: readonly Move[]) => ({ rules: RULES, moves: writeMoves(moves) })

/** Two mates at one table, and its code. */
export async function tableFor(host: Session, ...mates: [Session, string][]) {
  const started = await ask(host, 'start-table', { name: 'Priya', table: 'Harbour Lane' })
  const { id, code } = started.json.tables[0] as { id: string, code: string }
  for (const [mate, name] of mates)
    await ask(mate, 'join', { code, name })
  return { id, code }
}
