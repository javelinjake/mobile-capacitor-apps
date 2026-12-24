import type { RefusalCode } from '@ld/one-lap-core'
import { isApiError } from '@ld/api-client'

/** Why the server said no, or undefined if it did not say. */
export function refusalOf(error: unknown): RefusalCode | undefined {
  if (!isApiError(error))
    return undefined
  return (error.body as { errors?: Array<{ data?: { code?: RefusalCode } }> } | undefined)?.errors?.[0]?.data?.code
}

/** Words for a screen. The server's own, when it gave a reason. */
export function problemWords(error: unknown): string {
  if (isApiError(error) && refusalOf(error))
    return error.message
  if (isApiError(error) && error.status === 429)
    return 'That’s a lot of tries. Give it a minute.'
  return 'That didn’t get through. Check your signal and try again.'
}

/** Why a phone could not be given an account on its first launch. The server answering at all means there is a signal. */
export function startWords(error: unknown): string {
  if (isApiError(error) && error.status > 0 && error.status < 500)
    return problemWords(error)
  return 'You need a signal for your first track. After that, one that’s been opened can be driven without.'
}
