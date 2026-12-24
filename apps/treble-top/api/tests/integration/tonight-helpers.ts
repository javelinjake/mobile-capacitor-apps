import type { Game } from '@ld/treble-top-core'
import type { ApiResponse, Session } from './harness'
import { newNight, pickMat, recordOf, RULES, stepUp, throwInto } from '@ld/treble-top-core'

/** Which date it is on the phone. The tests run on the server’s own. */
export const tonight = () => new Date().toISOString().slice(0, 10)
export const nightsAway = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)

let keys = 0
/** Asks for something the way the app does: a new key for each thing asked. */
export function ask(session: Session, what: string, body: Record<string, unknown> = {}, key = `key-${++keys}`): Promise<ApiResponse> {
  return session.post(`/api/tonight/${what}`, { date: tonight(), ...body }, { headers: { 'idempotency-key': key } })
}

/** Plays a night to the end, winning this many matches with treble 20s, then hitting the wall, which “dog” pays for. */
export function playNight(date: string, wins: number): Game {
  let game = newNight(date)
  while (game.stage !== 'lost' && game.stage !== 'won') {
    if (game.stage === 'picking')
      game = pickMat(game, game.offer.find(mat => mat !== 'dog')!)
    game = stepUp(game)
    game = throwInto(game, game.run.match < wins ? { x: 0, y: -103 } : { x: 0, y: -400 })!.game
  }
  return game
}

export const scoreBody = (game: Game) => ({ rules: RULES, run: recordOf(game) })

/** Two mates at one table, and its code. */
export async function tableFor(host: Session, ...mates: [Session, string][]) {
  const started = await ask(host, 'start-table', { name: 'Priya', table: 'Quiz team' })
  const { id, code } = started.json.tables[0] as { id: string, code: string }
  for (const [mate, name] of mates)
    await ask(mate, 'join', { code, name })
  return { id, code }
}
