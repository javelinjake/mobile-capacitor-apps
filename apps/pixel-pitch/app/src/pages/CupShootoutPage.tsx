import { ScreenContent } from '@ld/mobile-ui'
import { LoadingState } from '@ld/ui'
import { CupShootout } from '@/features/game/components/league/CupShootout'
import { useClub } from '@/features/game/queries/use-game'

export function CupShootoutPage() {
  const club = useClub()
  return <ScreenContent>{club.data ? <CupShootout game={club.data} /> : <LoadingState message="Opening the clubhouse…" />}</ScreenContent>
}
