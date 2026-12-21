import { gameApi } from './game-api'

let sentFor: string | null = null

/**
 * Tells the server the device's time zone once a launch for each player, so quiet hours and the daily cap are their
 * own. Kept per user, not per launch: after signing out, the next account on this phone is told too. A failed send is
 * tried again next time.
 */
export function sendTimeZone(userId: string | null, send: (timeZone: string) => Promise<unknown> = timeZone => gameApi.updateNotificationPrefs({ timeZone })) {
  if (!userId || sentFor === userId)
    return
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  if (!timeZone)
    return
  sentFor = userId
  void send(timeZone).catch(() => {
    if (sentFor === userId)
      sentFor = null
  })
}
