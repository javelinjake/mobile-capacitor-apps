import type { ServerMessage } from '@ld/roomsnug-core'
import type { RoomService } from './types'
import { getEnvConfig } from '@/config/env.config'

const base = () => getEnvConfig().VITE_ROOM_URL
/** The frame the room server answers without waking the room. Must match the server's. */
const KEEPALIVE = 'ka'
/** The close code for "this room has ended". Must match the server's `CLOSE.roomEnded`. */
const ROOM_ENDED = 4004

/** The room server over HTTP and one WebSocket per room. */
export const liveRoomService: RoomService = {
  async create() {
    const response = await fetch(`${base()}/rooms`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
    if (!response.ok)
      throw new Error('Could not start a room')
    return await response.json() as { code: string, joinToken: string }
  },

  async find(code) {
    try {
      const response = await fetch(`${base()}/rooms/${encodeURIComponent(code)}`)
      if (response.status === 429)
        return { ok: false, reason: 'slow-down' }
      if (response.status === 404)
        return { ok: false, reason: 'no-room' }
      // The server is having trouble: the room may well be there. Say so as "could not reach", which tries again.
      if (!response.ok)
        return { ok: false, reason: 'offline' }
      const summary = await response.json()
      return summary.ended ? { ok: false, reason: 'no-room' } : { ok: true, summary }
    }
    catch {
      return { ok: false, reason: 'offline' }
    }
  },

  open(code, joinToken, handlers) {
    const socket = new WebSocket(`${base().replace(/^http/, 'ws')}/rooms/${encodeURIComponent(code)}/ws?t=${encodeURIComponent(joinToken)}`)
    let opened = false
    socket.addEventListener('open', () => {
      opened = true
      handlers.onOpen()
    })
    socket.addEventListener('message', (event) => {
      if (typeof event.data !== 'string')
        return
      if (event.data === KEEPALIVE)
        return handlers.onAlive()
      try {
        handlers.onMessage(JSON.parse(event.data) as ServerMessage)
      }
      catch {
        // Not JSON: nothing the app can use.
      }
    })
    socket.addEventListener('close', (event) => {
      // Closed by the server for good, or dropped. A handshake the server refused (no such room, a wrong link, too
      // many tries) closes before it opens with 1006, the same as no network: the client asks which it was.
      handlers.onClose({ gone: event.code === ROOM_ENDED, opened })
    })
    return {
      send: (message) => {
        if (socket.readyState !== WebSocket.OPEN)
          return false
        socket.send(JSON.stringify(message))
        return true
      },
      // The platform answers this itself, so a quiet lobby costs nothing and the room can sleep.
      check: () => socket.readyState === WebSocket.OPEN && socket.send(KEEPALIVE),
      close: () => socket.close(1000),
    }
  },
}
