import type { FairResult, Move } from '@ld/flea-market-core'
import { canPair, lookAt, PLACES, playDay, resultOf, startFair, writeMoves } from '@ld/flea-market-core'

/**
 * Made-up neighbours, for tests and the playtest build. They play the real Sunday by the real rules, so what they did can
 * be looked at the way anybody’s can.
 */
interface Neighbour {
  name: string
  /** What they ask for first, against the usual price. Null takes whatever is offered. */
  asks: number | null
}

const NEIGHBOURS: readonly Neighbour[] = [
  { name: 'Leah', asks: 1.5 },
  { name: 'Marcus', asks: 1.2 },
  { name: 'Dad', asks: null },
]
export const STILL_TO_PLAY = ['Jo']

function nextMove(view: ReturnType<typeof lookAt>, asks: number | null): Move | null {
  for (const place of PLACES) {
    const customer = view.here[place]
    if (!customer || customer.readyAt === null)
      continue
    const { least, most, step } = customer.slider
    const price = asks === null || customer.cameUp > 0 ? 0 : Math.min(most, least + Math.round((customer.usual * asks - least) / step) * step)
    return price > customer.offer ? { kind: 'ask', at: customer.readyAt, place, price } : { kind: 'take', at: customer.readyAt, place }
  }
  for (const [from, held] of view.board.entries()) {
    const to = held ? view.board.findIndex((other, at) => at > from && other !== null && canPair(held, other)) : -1
    if (to >= 0)
      return { kind: 'put', from, to }
  }
  if (view.van < 1)
    return null
  return view.board.includes(null) ? { kind: 'van' } : { kind: 'scrap', at: 0 }
}

function playAs(date: string, { name, asks }: Neighbour): FairResult & { name: string, moves: string } {
  const moves: Move[] = []
  let day = startFair(date)
  for (let move = nextMove(lookAt(day), asks); move; move = nextMove(lookAt(day), asks)) {
    day = playDay(day, move).day
    moves.push(move)
  }
  return { ...resultOf(day), name, moves: writeMoves(moves) }
}

const played = new Map<string, ReturnType<typeof playAs>[]>()

export function neighboursOn(date: string) {
  const before = played.get(date)
  if (before)
    return before
  const now = NEIGHBOURS.map(neighbour => playAs(date, neighbour))
  played.set(date, now)
  return now
}
