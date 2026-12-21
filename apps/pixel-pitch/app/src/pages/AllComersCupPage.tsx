import { ScreenContent } from '@ld/mobile-ui'
import { LoadingState } from '@ld/ui'
import { AllComersScreen } from '@/features/game/components/league/AllComersScreen'
import { useClub } from '@/features/game/queries/use-game'

export function AllComersCupPage() {
  const club = useClub()
  return <ScreenContent>{club.data ? <AllComersScreen game={club.data} /> : <LoadingState message="Opening the clubhouse…" />}</ScreenContent>
}
