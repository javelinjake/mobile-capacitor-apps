import { WithToday } from '@/components/WithToday'
import { GarageScreen } from '@/features/garage/GarageScreen'

export function GaragePage() {
  return (
    <WithToday title="Garage">
      {({ today, onBack }) => <GarageScreen me={today.me} hasGoldWing={today.crews.some(crew => crew.winners.includes(today.me.id))} onBack={onBack} />}
    </WithToday>
  )
}
