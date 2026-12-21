import { ScreenContent } from '@ld/mobile-ui'
import { useParams } from 'react-router'
import { TeamScreen } from '@/features/game/components/league/TeamScreen'

export function TeamPage() {
  const { index } = useParams()
  return <ScreenContent><TeamScreen index={Number(index)} /></ScreenContent>
}
