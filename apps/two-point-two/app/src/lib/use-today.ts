import { useNow } from '@ld/react-utils'
import { dayAt } from './clock'

/** Today's date by the phone. It moves on by itself, so a screen left open overnight is right in the morning. */
export function useToday(): string {
  return dayAt(useNow(60_000))
}
