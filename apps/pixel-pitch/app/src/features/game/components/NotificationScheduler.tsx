import { isNativePlatform } from '@ld/native'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { useNotificationSettings } from '@/hooks/use-notification-settings'
import { ALERT_SCREEN, buildNotificationPlans, combineGroundsAlerts } from '../lib/notification-plans'
import { useCrewClash, useCrewStatus, useCrewSuper } from '../queries/use-crew'
import { useClub, useGameConfig } from '../queries/use-game'

/**
 * Keeps the phone's local alerts in step with the club: results, the evening kick-off, the streak, the arcade, the
 * shelf, the crew's Super Computer and Clash and, for a player who stays away, a nudge and the return gift. The times
 * come from the same rules the server uses, so an alert fires when the thing has really happened. It rebuilds the
 * whole schedule whenever the club changes; the phone's alerts are replaced, never stacked. Tapping one opens the
 * screen it is about. Nothing happens on the web.
 */
export function NotificationScheduler() {
  const club = useClub()
  const config = useGameConfig()
  const navigate = useNavigate()
  const [enabled] = useNotificationSettings()
  const game = club.data
  // The crew's Super Computer and Clash weeks, for their alerts, when the player is in a crew.
  const crew = useCrewStatus().data?.crew ?? null
  const superView = useCrewSuper(Boolean(crew)).data
  const clash = useCrewClash(Boolean(crew)).data
  const crewName = crew?.crew.name

  useEffect(() => {
    if (!game || !isNativePlatform())
      return
    const plans = combineGroundsAlerts(buildNotificationPlans(game, config, crewName ? { name: crewName, super: superView, clash } : undefined), enabled)
    void import('@ld/native/notifications').then(({ rescheduleLocalNotifications }) => rescheduleLocalNotifications(plans, { enabledTypes: enabled }))
  }, [game, config, enabled, superView, clash, crewName])

  useEffect(() => {
    if (!isNativePlatform())
      return
    let stop = () => {}
    let live = true
    void import('@ld/native/notifications').then(({ onNotificationTap }) => {
      if (live)
        stop = onNotificationTap(type => void navigate(ALERT_SCREEN[type] ?? '/club'))
    })
    return () => {
      live = false
      stop()
    }
  }, [navigate])

  return null
}
