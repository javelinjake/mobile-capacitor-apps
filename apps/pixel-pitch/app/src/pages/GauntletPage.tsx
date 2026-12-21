import { ScreenContent } from '@ld/mobile-ui'
import { LoadingState } from '@ld/ui'
import { GauntletHome } from '@/features/game/components/gauntlet/GauntletHome'
import { useClub } from '@/features/game/queries/use-game'

export function GauntletPage() {
  const club = useClub()
  return <ScreenContent>{club.data ? <GauntletHome game={club.data} /> : <LoadingState message="Opening the clubhouse…" />}</ScreenContent>
}
