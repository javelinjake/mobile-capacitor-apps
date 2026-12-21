import { ScreenContent } from '@ld/mobile-ui'
import { LoadingState } from '@ld/ui'
import { ClashPlay } from '@/features/game/components/crew/ClashPlay'
import { useClub } from '@/features/game/queries/use-game'

export function ClashPlayPage() {
  const club = useClub()
  return <ScreenContent>{club.data ? <ClashPlay game={club.data} /> : <LoadingState message="Opening the clubhouse…" />}</ScreenContent>
}
