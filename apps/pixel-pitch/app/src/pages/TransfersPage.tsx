import { ScreenContent } from '@ld/mobile-ui'
import { TransfersView } from '@/features/game/components/screens'

/** The transfer list on a page of its own: named players to buy, not packs. */
export function TransfersPage() {
  return <ScreenContent><TransfersView /></ScreenContent>
}
