import { isApiError } from '@ld/api-client'

/** The refusal code the server (or the mock) sent with an error, such as `day-finished`. */
export function errorCode(error: unknown): string | undefined {
  if (!isApiError(error))
    return undefined
  return (error.body as { errors?: Array<{ data?: { code?: string } }> } | undefined)?.errors?.[0]?.data?.code
}
