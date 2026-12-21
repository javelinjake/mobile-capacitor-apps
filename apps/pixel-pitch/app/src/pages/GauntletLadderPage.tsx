import type { GauntletLadderId } from '@ld/pixel-pitch-core'
import { ScreenContent } from '@ld/mobile-ui'
import { GAUNTLET_LADDERS } from '@ld/pixel-pitch-core'
import { LoadingState } from '@ld/ui'
import { Navigate, useParams } from 'react-router'
import { GauntletLadder } from '@/features/game/components/gauntlet/GauntletLadder'
import { GAUNTLET_PAGE } from '@/features/game/lib/gauntlet'
import { useClub } from '@/features/game/queries/use-game'

export function GauntletLadderPage() {
  const club = useClub()
  const { ladder } = useParams()
  if (!(GAUNTLET_LADDERS as readonly string[]).includes(ladder ?? ''))
    return <Navigate to={GAUNTLET_PAGE} replace />
  // A new page per ladder: nothing of one ladder's match carries into another's.
  return <ScreenContent>{club.data ? <GauntletLadder key={ladder} game={club.data} ladder={ladder as GauntletLadderId} /> : <LoadingState message="Opening the clubhouse…" />}</ScreenContent>
}
