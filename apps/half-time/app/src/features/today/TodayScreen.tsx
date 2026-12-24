import type { Save } from '@ld/half-time-core'
import type { Boast } from '@/lib/share/boast'
import { dailyFor, missedDailies } from '@ld/half-time-core'
import { addDays } from '@ld/utils/date/local-time'
import { useNavigate } from 'react-router'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { ShareButton } from '@/components/share/ShareButton'
import { ShareCard } from '@/components/share/ShareCard'
import { MISSED, unlockPlace } from '@/lib/places'
import { shopMode } from '@/lib/services/shop'
import { telemetry } from '@/lib/services/telemetry'
import { ThisWeek } from './ThisWeek'

/** Today's grid once it has been played: the picture, the week, and what is coming tomorrow. */
export function TodayScreen({ save, today, boast, onBack }: { save: Save, today: string, boast: Boast, onBack: () => void }) {
  const navigate = useNavigate()
  const missed = missedDailies(save, today).length
  const canCatchUp = missed > 0 && (save.unlocked || shopMode() !== 'none')
  return (
    <Screen onBack={onBack}>
      <TitleBar title="Today’s grid" onBack={onBack} />
      <ScreenBody className="gap-[1.125rem] short:gap-3">
        <ShareCard boast={boast} />
        <ThisWeek save={save} today={today} />
        <p className="text-center text-[1.0625rem]">{`Tomorrow: ${dailyFor(addDays(today, 1)).headline}`}</p>
      </ScreenBody>
      <ScreenActions>
        <ShareButton boast={boast} className="btn-secondary btn-main w-full" onShared={() => telemetry.track('daily_shared', { lights: boast.won })}>Share this</ShareButton>
        {canCatchUp
          ? <button type="button" className="btn btn-neutral w-full" onClick={() => void navigate(save.unlocked ? MISSED : unlockPlace('missed-day'))}>{missed === 1 ? 'Play the one you missed' : `Play the ${missed} you’ve missed`}</button>
          : null}
      </ScreenActions>
    </Screen>
  )
}
