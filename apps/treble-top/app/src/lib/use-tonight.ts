import { useNow } from '@ld/react-utils'
import { dayAt, timeLeft } from './clock'

/** Tonight's date by the phone, and how long is left of it. It moves on by itself if a screen is left open. */
export function useTonight(): { date: string, left: string } {
  const now = useNow(60_000)
  return { date: dayAt(now), left: timeLeft(now) }
}
