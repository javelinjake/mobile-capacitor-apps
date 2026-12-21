import { isApiError } from '@ld/api-client'
import { isGameRuleError } from '@ld/pixel-pitch-core'

/**
 * The rules turned a request down (a play timed out or was too fast, a ticket that is no longer open), as against the
 * phone being offline or the server failing. A refused request will be refused again, so it is not offered again.
 */
export const refused = (error: unknown) => isGameRuleError(error) || isMockRefusal(error) || (isApiError(error) && error.status >= 400 && error.status < 500)

/** The mock's refusal (`MockRuleError`): an error with a 4xx `status`, as the api's would have. */
function isMockRefusal(error: unknown): error is Error & { status: number, code?: unknown } {
  const status = (error as { status?: unknown } | null)?.status
  return error instanceof Error && !isApiError(error) && typeof status === 'number' && status >= 400 && status < 500
}

/**
 * The rule that turned a request down (`crew-code`, `cup-rule`…), or null when it was not a refusal: the mock throws a
 * GameRuleError with it, and the api answers `{ errors: [{ data: { code } }] }`.
 */
export function refusalCode(error: unknown): string | null {
  if (isGameRuleError(error))
    return error.code
  if (isMockRefusal(error))
    return typeof error.code === 'string' ? error.code : null
  if (!isApiError(error))
    return null
  const code = (error.body as { errors?: Array<{ data?: { code?: unknown } }> } | undefined)?.errors?.[0]?.data?.code
  return typeof code === 'string' ? code : null
}
