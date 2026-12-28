import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { seasonOf } from '@ld/one-lap-core'
import { addDays } from '@ld/utils/date/local-time'
import { useQueryClient } from '@tanstack/react-query'
import { mockNow, setMockNow } from '@/lib/race/mock/clock'
import { openNextCup } from '@/lib/race/mock/levels'
import { changeWorld } from '@/lib/race/mock/world'
import { raceKeys } from '@/lib/race/race-keys'
import { useToday } from '@/lib/race/use-race'
import { longDate } from '@/lib/words'

const DAY_MS = 86_400_000

/** For trying the game without a server. A live build has none of this. */
export function PlaytestTools() {
  const client = useQueryClient()
  const { today } = useToday()
  const refresh = () => void client.invalidateQueries({ queryKey: raceKeys.all })
  if (!today)
    return null
  const hasSeason = today.me.seasons.length > 0
  return (
    <SettingsGroup label="Playtest tools" footer="Only in the build with pretend mates.">
      <SettingsRow
        label="Go to tomorrow"
        value={longDate(addDays(today.day, 1))}
        onClick={() => {
          setMockNow(mockNow() + DAY_MS)
          refresh()
        }}
      />
      <SettingsRow
        label={hasSeason ? 'Give the season back' : 'Have the season'}
        onClick={() => {
          changeWorld(world => ({ ...world, me: { ...world.me, seasons: hasSeason ? [] : [seasonOf(today.day).id] } }))
          refresh()
        }}
      />
      <SettingsRow
        label="Open the next cup"
        onClick={() => {
          openNextCup()
          refresh()
        }}
      />
    </SettingsGroup>
  )
}
