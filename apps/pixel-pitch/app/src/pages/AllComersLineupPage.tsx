import { ScreenContent } from '@ld/mobile-ui'
import { LoadingState } from '@ld/ui'
import { AllComersLineup } from '@/features/game/components/league/AllComersLineup'
import { useClub } from '@/features/game/queries/use-game'

export function AllComersLineupPage() {
  const club = useClub()
  return <ScreenContent>{club.data ? <AllComersLineup game={club.data} /> : <LoadingState message="Opening the clubhouse…" />}</ScreenContent>
}
