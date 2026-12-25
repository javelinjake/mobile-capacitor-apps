import type { Refusal } from '@ld/mother-dough-core'
import { isApiError } from '@ld/api-client'

const WORDS: Record<Refusal, string> = {
  'bad-name': 'Not that name. Strangers will read it.',
  'bad-jar': 'That jar didn’t make sense to the other end. Update the app and try again.',
  'no-such-piece': 'There’s no jar behind that link.',
  'already-opened': 'Somebody’s already taken him home.',
  'one-each': 'You’ve already got one. One jar each.',
  'too-soon': 'He’s only just been split. Let him get his breath back.',
  'nobody-home': 'His family’s lost touch with him.',
  'not-family': 'He’s not in your family.',
}
const OFFLINE = 'Couldn’t reach the family. Try again when you’ve got signal.'
const TOO_FAST = 'That’s a lot at once. Give it a few minutes.'

/** Which of the reasons the server gave, or null when it was something else. */
export function refusalOf(error: unknown): Refusal | null {
  const { errors } = (isApiError(error) ? error.body ?? {} : {}) as { errors?: { data?: { code?: unknown } }[] }
  const code = errors?.[0]?.data?.code
  return typeof code === 'string' && code in WORDS ? code as Refusal : null
}

/** Why the server would not do something, in words. Anything it never answered is put down to the signal. */
export function sayRefusal(error: unknown): string {
  const refusal = refusalOf(error)
  if (refusal)
    return WORDS[refusal]
  return isApiError(error) && error.status === 429 ? TOO_FAST : OFFLINE
}
