import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { DAY, HOUR, newSave } from '@ld/mother-dough-core'
import { useNavigate } from 'react-router'
import { localTime, skipTime, useTime } from '@/lib/clock'
import { MOCK_CODE } from '@/lib/family/family.mock'
import { queryClient } from '@/lib/family/query'
import { giftPlace } from '@/lib/places'
import { mockStorage } from '@/lib/platform/mock-storage'
import { game } from '@/lib/save/game'

const SKIPS = [['Skip an hour', HOUR], ['Skip seven hours', 7 * HOUR], ['Skip a day', DAY], ['Skip five days', 5 * DAY]] as const

/** Playtest tools: move the time on, open the pretend link, start again. Only in the playtest build. */
export default function PlaytestTools() {
  const navigate = useNavigate()
  const { day, hour } = localTime(useTime())

  return (
    <SettingsGroup label="Playtest tools" footer="Only in the playtest build. Time skipped is put back when the app is closed. A piece you send is opened by a pretend friend after two minutes.">
      <SettingsRow label="The game thinks it’s" value={`${day}, ${hour}:00`} />
      {SKIPS.map(([label, time]) => <SettingsRow key={label} label={label} onClick={() => skipTime(time)} />)}
      <SettingsRow label="Open a friend’s link" onClick={() => void navigate(giftPlace(MOCK_CODE))} />
      <SettingsRow label="Give the purchase back" onClick={() => game.change(save => ({ ...save, ownsJars: false, look: 'blue' }))} />
      <SettingsRow
        label="Forget everything"
        destructive
        onClick={() => {
          mockStorage().removeItem('mother-dough-mock-family')
          queryClient.clear()
          game.change(newSave)
        }}
      />
    </SettingsGroup>
  )
}
