import type { FcmSender, NotifyResult } from '@ld/backend'
import type { Payload } from 'payload'
import { notifyUser } from '@ld/backend'
import { appMeta } from '../../../app/app.meta'

// Three messages, one a day at most, and each can be turned off. `notifyUser` keeps to that; this only says it.

export const MESSAGE_TYPES = ['lost-first', 'two-hours-left', 'week-won'] as const
export type MessageType = typeof MESSAGE_TYPES[number]

let sender: FcmSender | null | undefined

/** Integration tests only: send through this instead of Firebase. */
export function setSenderForTests(next: FcmSender | null | undefined) {
  sender = next
}

/** Never fails whoever called it: the table is the truth, and a message is a courtesy. */
export async function tell(payload: Payload, message: { userId: number | string, type: MessageType, key: string, body: string, path: string }, now: number): Promise<NotifyResult | null> {
  try {
    return await notifyUser(payload, { ...message, title: appMeta.name, now, ...(sender === undefined ? {} : { sender }) })
  }
  catch (error) {
    payload.logger.error({ err: error, msg: `Could not send ${message.type}.` })
    return null
  }
}
