import type { ActionContext, FcmSender, PushMessage } from '@ld/backend'
import { sendPushToUser } from '@ld/backend'

// Crew push: only for what another player did (asked to join, said yes, removed, handed over the lead). Anything at
// a set time (the Super Computer's kick-off, a go waiting) is a local alert the phone schedules itself. Push needs
// Firebase on the api (`FIREBASE_SERVICE_ACCOUNT_JSON`); without it nothing is sent, and the action goes on as normal.

/** Where a crew push opens the app. */
export const CREW_PATH = '/league?view=crew'

let sender: FcmSender | null | undefined

/** Integration tests only: the sender to send through instead of Firebase. `undefined` puts Firebase back. */
export function setCrewPushSenderForTests(next: FcmSender | null | undefined) {
  sender = next
}

/**
 * Tells other players something, on every phone they have registered. Never the caller themself, never more than
 * once each, and never a reason for the action to fail: a push that cannot be sent is dropped. It goes once the
 * action's writes have committed (`ctx.afterCommit`), so a refused or rolled-back action tells nobody, and the action's
 * row locks are not held while Firebase answers.
 */
export function notifyPlayers(ctx: Pick<ActionContext, 'payload' | 'user' | 'afterCommit'>, owners: ReadonlyArray<number | string>, message: Omit<PushMessage, 'data'>, path = CREW_PATH) {
  const recipients = [...new Set(owners.map(String))].filter(owner => owner !== String(ctx.user.id))
  if (recipients.length === 0)
    return
  ctx.afterCommit(async () => {
    for (const owner of recipients) {
      try {
        await sendPushToUser(ctx.payload, owner, { ...message, data: { path } }, sender !== undefined ? { sender } : {})
      }
      catch {
        // A push is a courtesy: the crew record is the truth, and the app shows it on the next look.
      }
    }
  })
}
