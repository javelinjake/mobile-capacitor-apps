import type { GameMessage, GameView, PlayerView, RoomView } from '@ld/roomsnug-core'
import { useNow } from '@ld/react-utils'
import { useCallback, useEffect, useRef, useState } from 'react'
import { sendToRoom } from '@/lib/room/client'
import { andList } from '@/lib/words'
import { useRoomStore } from '@/stores/room.store'

/**
 * The server's time now, for an event handler or an animation frame: the moment of a tap, a step of a ride. This
 * phone's clock put right by the offset measured from the room's pings. A screen showing a timer uses `useServerNow`.
 */
export function serverNow(): number {
  return Date.now() + useRoomStore.getState().clockOffset
}

/**
 * The server's time, re-rendering a few times a second, for timers. While the game is paused it stands still: the
 * game's screen is kept under the paused card, and its timers must not run out, tick or send anything meanwhile.
 * The room gives every timer its time again when it resumes.
 */
export function useServerNow(everyMs = 200): number {
  const offset = useRoomStore(state => state.clockOffset)
  const paused = useRoomStore(state => state.room?.status === 'paused')
  const now = useNow(everyMs) + offset
  const [stoppedAt, setStoppedAt] = useState<number | null>(paused ? now : null)
  if (paused !== (stoppedAt !== null))
    setStoppedAt(paused ? now : null)
  return paused ? stoppedAt ?? now : now
}

/** Milliseconds from now until a server time. Never negative. */
export function useRemaining(until: number, everyMs = 200): number {
  return Math.max(0, until - useServerNow(everyMs))
}

/** One kind of game message, by its `t`: `MessageOf<'quiz.answer'>`. */
export type MessageOf<T extends GameMessage['t']> = Extract<GameMessage, { t: T }>

interface Held<M> {
  scope: string | number
  message: M
  /** The last thing the room had refused when this was sent: a newer refusal means this one was refused. */
  problem: number
}

/**
 * Sends a message the room must not miss (an answer, a drawing, a tap) and holds it until the room shows it.
 *
 * `waiting` is the message from the moment it is sent, so the screen moves on at once. It stays until `confirmed`
 * says the room's view has it, and then the view speaks for itself. If the line was down or dropped before the
 * message arrived, it goes again as soon as the room lets this phone back in. If the room refused it, `waiting` goes
 * back to null, so the player can have another go. `scope` is the question, round or turn it belongs to: a message
 * held for one never shows in the next.
 */
export function useRoomSend<M extends GameMessage>(scope: string | number, confirmed: (message: M) => boolean) {
  const [held, setHeld] = useState<Held<M> | null>(null)
  const problem = useRoomStore(state => state.problem?.id ?? 0)
  const connection = useRoomStore(state => state.connection)
  const waiting = held && held.scope === scope && held.problem === problem && !confirmed(held.message) ? held.message : null

  // Back in the room after a drop: send again what it has not seen. The state that came with the welcome is already
  // in `confirmed`.
  const latest = useRef(waiting)
  useEffect(() => {
    latest.current = waiting
  })
  useEffect(() => {
    if (latest.current)
      sendToRoom(latest.current)
  }, [connection])

  const send = useCallback((message: M) => {
    setHeld({ scope, message, problem: useRoomStore.getState().problem?.id ?? 0 })
    sendToRoom(message)
  }, [scope])

  return { waiting, send }
}

export function playerOf(room: RoomView, id: string | null | undefined): PlayerView | undefined {
  return room.players.find(player => player.id === id)
}

/** A player's name for a sentence: "you" for the viewer. */
export function nameOf(room: RoomView, id: string | null | undefined, you = 'you'): string {
  if (id && id === room.you)
    return you
  return playerOf(room, id)?.name ?? 'Someone'
}

export function isHost(room: RoomView): boolean {
  return room.you !== null && room.hostId === room.you
}

/** Whether this viewer is playing the game on screen (not waiting for the next one, not the big screen). */
export function isPlaying(room: RoomView, game: GameView): boolean {
  return room.you !== null && game.players.includes(room.you)
}

/** "Sam, Olu and you". */
export const listNames = andList
