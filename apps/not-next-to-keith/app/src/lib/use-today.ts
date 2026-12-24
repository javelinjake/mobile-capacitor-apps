import { useNow } from '@ld/react-utils'
import { dayAt } from './clock'

/** Today's date by the phone, and the minute it is. Both move on by themselves, so a screen left open overnight is right in the morning. */
export function useToday(): { today: string, now: number } {
  const now = useNow(60_000)
  return { today: dayAt(now), now }
}
