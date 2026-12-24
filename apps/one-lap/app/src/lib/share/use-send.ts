import type { Sent } from './links'
import { useToast } from '@ld/ui'
import { inviteFor, sendLink } from './links'

const SAID: Partial<Record<Sent, string>> = {
  copied: 'Link copied. Paste it in the chat.',
  failed: 'That couldn’t be sent from here. Read out the code instead.',
}

/** Sends the link to a group, and says so when it was copied and not sent. */
export function useInviteSender() {
  const toast = useToast()
  return async (crew: { name: string, code: string }) => {
    const words = SAID[await sendLink(inviteFor(crew))]
    if (words)
      toast.push(words)
  }
}
