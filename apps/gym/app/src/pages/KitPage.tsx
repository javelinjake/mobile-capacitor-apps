import { AppBar } from '@ld/mobile-ui'
import { useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { kitKey } from '@/features/settings/kit'
import { KitSettings } from '@/features/settings/KitSettings'
import { SaveError } from '@/features/workout/SaveError'

export function KitPage() {
  const { library } = useWorkout()
  const navigate = useNavigate()
  return (
    <>
      <AppBar title="Rest, bar and weights" onHome={() => navigate('/')} onBack={() => navigate('/settings')} />
      <KitSettings key={kitKey(library.settings)} error={<SaveError compact />} />
    </>
  )
}
