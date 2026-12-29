import { Navigate } from 'react-router'
import { TicketScreen } from '@/components/TicketScreen'
import { useGame } from '@/lib/game/game'
import { HOME } from '@/lib/places'
import { useGoBack } from '@/lib/use-go-back'

/** My ticket, from After the ending or from Settings. */
export function TicketPage() {
  const goBack = useGoBack()
  const ticket = useGame(view => view.save.ticket)
  return ticket ? <TicketScreen ticket={ticket} onJoin={goBack} onBack={goBack} /> : <Navigate to={HOME} replace />
}
