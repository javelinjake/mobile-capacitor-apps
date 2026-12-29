import type { TableRefusal } from '@ld/flea-market-core'
import { isApiError } from '@ld/api-client'
import { TABLE } from '@ld/flea-market-core'

const FULL = `That table’s full. ${TABLE.mostSeats} is the most.`

/** `group-full` is what the shared part of the server calls a table with no seats left. */
const WORDS: Record<TableRefusal | 'group-full', string> = {
  'bad-name': 'Pick a different name.',
  'no-such-table': 'There’s no table with that code.',
  'table-full': FULL,
  'group-full': FULL,
  'too-many-tables': `You can be at ${TABLE.mostTables} tables. Leave one first.`,
  'other-rules': 'Your Sunday needs the newest Flea Market. Update the app.',
  'not-sunday': 'That Sunday’s over, so your takings didn’t go up.',
  'bad-fair': 'Your takings didn’t add up at the other end, so they aren’t on the table.',
}
const OFFLINE = 'Couldn’t reach the table. Try again when you’ve got signal.'
const TOO_FAST = 'That’s a lot of tables. Give it a while and try again.'

function codeOf(body: unknown): string | undefined {
  const { errors } = (body ?? {}) as { errors?: { data?: { code?: unknown } }[] }
  const code = errors?.[0]?.data?.code
  return typeof code === 'string' ? code : undefined
}

/** Why the server would not do something, in words. Anything it never answered is put down to the signal. */
export function sayRefusal(error: unknown): string {
  if (!isApiError(error))
    return OFFLINE
  const code = codeOf(error.body)
  if (code && code in WORDS)
    return WORDS[code as keyof typeof WORDS]
  return error.status === 429 ? TOO_FAST : OFFLINE
}
