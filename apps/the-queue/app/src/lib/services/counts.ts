import type { GameEvent } from '@/lib/game/events'
import { createTelemetry } from '@ld/telemetry'
import { postHogSink } from '@ld/telemetry/browser'
import { isTestBuild } from '@/lib/build'

/** What each count says. Each one answers a question, and none says anything about the player. */
interface Counts {
  /** Does the real pace match the table? */
  place_reached: { place: number, minutes: number }
  /** Do people take the reset? Which rumour it was, or `not yet`. */
  rumour_spread: { rumour: string }
  /** Do they get as far as being asked? */
  paywall_seen: { minutes: number }
  /** Is the free part long enough? */
  unlock_bought: { minutes: number }
  /** How many people finish? */
  ending_reached: { days: number }
}

const key = import.meta.env.VITE_POSTHOG_KEY?.trim()
const telemetry = createTelemetry<Counts>({ analytics: key ? postHogSink({ key }) : undefined })

/** Without anywhere to send them, there's nothing to ask about. Test builds show the switch anyway. */
export const canCount = Boolean(key) || isTestBuild

/** Yes or no. The code that sends them isn't even fetched until it's a yes. */
export function allowCounts(isAllowed: boolean): Promise<void> {
  return telemetry.setConsent({ analytics: isAllowed, crashReports: false, decided: true })
}

export function count(event: GameEvent) {
  switch (event.name) {
    case 'place_reached': return telemetry.track(event.name, { place: event.place, minutes: event.minutes })
    case 'rumour_spread': return telemetry.track(event.name, { rumour: event.rumour })
    case 'paywall_seen':
    case 'unlock_bought': return telemetry.track(event.name, { minutes: event.minutes })
    case 'ending_reached': return telemetry.track(event.name, { days: event.days })
  }
}
