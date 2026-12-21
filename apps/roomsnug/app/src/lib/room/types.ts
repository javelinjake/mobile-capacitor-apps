import type { ClientMessage, RoomSummary, ServerMessage } from '@ld/roomsnug-core'

/** One open line to a room. */
export interface RoomLink {
  /** Hands a message to the line. False when the line is not open, so the message did not go. */
  send: (message: ClientMessage) => boolean
  /** Asks "are you there?" in a way the server answers without waking the room. The answer comes to `onAlive`. */
  check: () => void
  close: () => void
}

/** How a line ended. */
export interface LinkClose {
  /** The server said the room is not there any more: do not try again. */
  gone: boolean
  /**
   * Whether the line ever opened. One refused before it opened carries no reason (a browser reports 1006 for every
   * refused handshake, and for no network at all), so the client asks the service whether the room is still there.
   */
  opened: boolean
}

export interface LinkHandlers {
  onOpen: () => void
  onMessage: (message: ServerMessage) => void
  /** The server answered a `check`. */
  onAlive: () => void
  /** The line dropped, or never opened. */
  onClose: (close: LinkClose) => void
}

export type FindResult
  = | { ok: true, summary: RoomSummary }
    | { ok: false, reason: 'no-room' | 'slow-down' | 'offline' }

/** Where rooms live: the room server, or the practice room in the browser. The screens cannot tell which. */
export interface RoomService {
  create: () => Promise<{ code: string, joinToken: string }>
  find: (code: string) => Promise<FindResult>
  open: (code: string, joinToken: string, handlers: LinkHandlers) => RoomLink
}
