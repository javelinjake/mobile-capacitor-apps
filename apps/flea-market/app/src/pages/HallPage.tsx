import { useGoBack } from '@ld/app-kit/router'
import { useNavigate } from 'react-router'
import { HallScreen } from '@/features/hall/HallScreen'
import { DOORS, unlockPlace } from '@/lib/places'

export function HallPage() {
  const navigate = useNavigate()
  return <HallScreen onBack={useGoBack()} onOpenDoors={() => void navigate(DOORS, { replace: true })} onUnlock={() => void navigate(unlockPlace('hall'))} />
}
