import type { ErrorCode } from './context'
import type { RoomView } from './view'
import * as v from 'valibot'
import { GAME_KINDS } from './types'

/**
 * Every message a phone and the room server exchange, defined once. Messages are JSON objects with a `t` field
 * naming the type. The server checks each one against these schemas and drops anything that does not fit.
 */

const id = v.pipe(v.string(), v.minLength(1), v.maxLength(64))
const index = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1000))

export const helloSchema = v.object({
  t: v.literal('hello'),
  /** Both present: a rejoin. The server checks the token before anything else. */
  playerId: v.optional(id),
  reconnectToken: v.optional(id),
  name: v.optional(v.pipe(v.string(), v.maxLength(64))),
  counter: v.optional(index),
  color: v.optional(index),
  agreed: v.optional(v.boolean()),
  /** A random id made on the device. Only its hash is kept. */
  deviceId: v.pipe(v.string(), v.minLength(8), v.maxLength(64)),
  /** The big screen: watches the room, takes no seat and sends no game messages. */
  spectator: v.optional(v.boolean()),
})

/** The messages that change a room once a player is in it. The room rules take these. */
export const gameMessageSchema = v.variant('t', [
  v.object({
    t: v.literal('host.start'),
    game: v.picklist(GAME_KINDS),
    packId: v.optional(id),
    /** Quick Quiz: a category of the pack, or `mixed`. */
    category: v.optional(id),
    /** Quick Quiz: who moves it on after each answer. Default manual. */
    pace: v.optional(v.picklist(['manual', 'quick'])),
    extraTime: v.optional(v.boolean()),
    /** A game's own setting, such as how Get in the Picture is photographed. The game checks it. */
    variant: v.optional(id),
  }),
  v.object({ t: v.literal('host.next') }),
  v.object({ t: v.literal('host.pause') }),
  v.object({ t: v.literal('host.resume') }),
  v.object({ t: v.literal('host.end') }),
  v.object({ t: v.literal('host.kick'), playerId: id }),
  v.object({ t: v.literal('host.transfer'), playerId: id }),
  v.object({ t: v.literal('host.settings'), extraTime: v.boolean() }),
  v.object({ t: v.literal('quiz.answer'), index, choice: index, elapsedMs: v.number() }),
  v.object({ t: v.literal('doodle.submit'), chainId: id, strokes: v.array(v.unknown()) }),
  v.object({ t: v.literal('doodle.vote'), awardIndex: index, chainId: id }),
  v.object({ t: v.literal('doodle.done'), awardIndex: index }),
  v.object({ t: v.literal('pens.choose'), kick: index, zone: index }),
  v.object({ t: v.literal('roastie.pick'), round: index, dishId: id }),
  v.object({ t: v.literal('sounds.pick'), round: index, playerIds: v.pipe(v.array(id), v.maxLength(11)) }),
  v.object({ t: v.literal('normal.claim'), round: index, done: v.boolean() }),
  v.object({ t: v.literal('claim.submit'), round: index, strokes: v.array(v.unknown()) }),
  v.object({ t: v.literal('claim.vote'), round: index, awardIndex: index, drawingId: id }),
  v.object({ t: v.literal('claim.done'), round: index, awardIndex: index }),
  v.object({ t: v.literal('tea.ready') }),
  v.object({ t: v.literal('tea.level'), level: v.pipe(v.number(), v.minValue(0), v.maxValue(1000)) }),
  v.object({ t: v.literal('tea.bell') }),
  v.object({ t: v.literal('lost.send'), itemId: id, to: id }),
  v.object({ t: v.literal('lost.skip'), customer: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(100_000)) }),
  v.object({ t: v.literal('boot.place'), pass: index, bootId: id, rotation: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(3)), x: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(20)), y: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(20)) }),
  /** Perfectly Normal Behaviour and Get in the Picture: the room's verdict on one claim. */
  v.object({ t: v.literal('judge.vote'), round: index, index, yes: v.boolean() }),
  v.object({ t: v.literal('wait.tap'), round: index, elapsedMs: v.number() }),
  v.object({ t: v.literal('minute.set'), index, stage: v.picklist(['answer', 'guess']), value: v.number(), done: v.optional(v.boolean()) }),
  v.object({ t: v.literal('report'), targetPlayerId: id, chainId: v.optional(id) }),
  v.object({ t: v.literal('block'), playerId: id }),
  v.object({ t: v.literal('leave') }),
])

export const clientMessageSchema = v.union([
  helloSchema,
  v.object({ t: v.literal('ping'), t0: v.number() }),
  /** Asks the server to check what this buyer owns and unlock it for the room. */
  v.object({ t: v.literal('unlock.claim'), buyerSession: v.pipe(v.string(), v.minLength(1), v.maxLength(512)) }),
  gameMessageSchema,
])

export type HelloMessage = v.InferOutput<typeof helloSchema>
export type GameMessage = v.InferOutput<typeof gameMessageSchema>
export type ClientMessage = v.InferOutput<typeof clientMessageSchema>

export type ServerMessage
  = | { t: 'welcome', playerId: string | null, reconnectToken: string | null, serverNow: number }
    | { t: 'pong', t0: number, ts: number }
    | { t: 'state', room: RoomView }
    | { t: 'error', code: ErrorCode, message: string }
    | { t: 'kicked' }

/** Messages that carry a drawing, and so may be as large as `limits.drawingBytes`. */
export const DRAWING_MESSAGES: readonly string[] = ['doodle.submit', 'claim.submit']

/** A message as it arrived, checked. Null means it is dropped. */
export function parseClientMessage(raw: unknown): ClientMessage | null {
  const result = v.safeParse(clientMessageSchema, raw)
  return result.success ? result.output : null
}
