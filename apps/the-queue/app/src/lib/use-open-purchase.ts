import { useNavigate } from 'react-router'
import { game } from '@/lib/game/game'
import { UNLOCK } from '@/lib/places'
import { count } from '@/lib/services/counts'

/** Opens You've come this far. Once it has been opened it never opens by itself again. */
export function useOpenPurchase(): () => void {
  const navigate = useNavigate()
  return () => {
    game.markOffered()
    count({ name: 'paywall_seen', minutes: game.minutesPlayed() })
    void navigate(UNLOCK)
  }
}
