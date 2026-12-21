import { ScreenContent } from '@ld/mobile-ui'
import { LoadingState } from '@ld/ui'
import { CupTieWatch } from '@/features/game/components/league/CupTieWatch'
import { useClub } from '@/features/game/queries/use-game'

export function CupTiePage() {
  const club = useClub()
  return <ScreenContent>{club.data ? <CupTieWatch game={club.data} /> : <LoadingState message="Opening the clubhouse…" />}</ScreenContent>
}
