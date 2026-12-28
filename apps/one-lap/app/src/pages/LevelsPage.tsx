import { useNavigate } from 'react-router'
import { LevelsScreen } from '@/features/levels/LevelsScreen'

export function LevelsPage() {
  const navigate = useNavigate()
  // Always home, and not the way you came: that is often the track you have just come off.
  return <LevelsScreen onBack={() => void navigate('/')} />
}
