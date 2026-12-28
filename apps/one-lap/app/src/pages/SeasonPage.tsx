import { seasonOf } from '@ld/one-lap-core'
import { WithToday } from '@/components/WithToday'
import { SeasonScreen } from '@/features/season/SeasonScreen'

export function SeasonPage() {
  return <WithToday title="The season">{({ today, onBack }) => <SeasonScreen season={seasonOf(today.day)} me={today.me} todaysMap={today.track?.points} onBack={onBack} />}</WithToday>
}
