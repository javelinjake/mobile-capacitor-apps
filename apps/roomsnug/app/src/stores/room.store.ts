import type { ErrorCode, RoomSummary, RoomView } from '@ld/roomsnug-core'
import { create } from 'zustand'

/**
 * Where this phone is with its room. Session state only: the room itself is the server's, sent whole after every
 * change, and nothing here is saved (the seat that lets a phone back in is kept by `lib/room/seat`).
 */
export type RoomPhase
  /** Nothing asked for yet. */
  = | 'idle'
  /** Looking the room up. */
    | 'finding'
  /** Found. Waiting for a name and a counter. */
    | 'join'
  /** The join (or the return to a held seat) is on its way. */
    | 'connecting'
    | 'in'
  /** The line dropped. Trying again. */
    | 'reconnecting'
  /** Not in the room any more, for the reason in `gone`. */
    | 'gone'

export type GoneReason = 'no-room' | 'slow-down' | 'offline' | 'kicked' | 'ended' | 'left'

export interface RoomProblem {
  /** Goes up with each one, so the same problem twice is still shown twice. */
  id: number
  code: ErrorCode
  message: string
}

export interface RoomState {
  code: string | null
  phase: RoomPhase
  gone: GoneReason | null
  summary: RoomSummary | null
  room: RoomView | null
  /** Add to this phone's clock to get the server's. */
  clockOffset: number
  /** Why the last try to join was refused: shown on the Join screen. */
  joinProblem: RoomProblem | null
  /** The last thing the server refused inside the room: shown as a passing message. */
  problem: RoomProblem | null
  /**
   * Goes up each time the room lets this phone in (a welcome, after the first join or a reconnect), so a screen
   * holding a message the room had not seen can send it again.
   */
  connection: number
}

export const initialRoomState: RoomState = {
  code: null,
  phase: 'idle',
  gone: null,
  summary: null,
  room: null,
  clockOffset: 0,
  joinProblem: null,
  problem: null,
  connection: 0,
}

export const useRoomStore = create<RoomState>(() => initialRoomState)
