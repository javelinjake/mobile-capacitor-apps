import { ScreenContent } from '@ld/mobile-ui'
import { LoadingState } from '@ld/ui'
import { SuperPlay } from '@/features/game/components/crew/SuperPlay'
import { useClub } from '@/features/game/queries/use-game'

export function SuperPlayPage() {
  const club = useClub()
  return <ScreenContent>{club.data ? <SuperPlay game={club.data} /> : <LoadingState message="Opening the clubhouse…" />}</ScreenContent>
}
