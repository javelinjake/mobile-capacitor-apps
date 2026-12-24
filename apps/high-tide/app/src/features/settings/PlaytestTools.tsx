import { openEverything } from '@ld/high-tide-core'
import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { useState } from 'react'
import { skipDays, today } from '@/lib/clock'
import { game } from '@/lib/save/game'

/** Playtest tools: skip a day, open or lock the beaches, start again. Only in the playtest build. */
export default function PlaytestTools() {
  const [day, setDay] = useState(today)

  function skipOne() {
    skipDays(1)
    setDay(today())
  }

  return (
    <SettingsGroup label="Playtest tools" footer="Only in the playtest build. Days skipped are put back when the app is closed.">
      <SettingsRow label="The game thinks it’s" value={day} />
      <SettingsRow label="Skip to tomorrow" onClick={skipOne} />
      <SettingsRow label="Open every beach" onClick={() => game.change(openEverything)} />
      <SettingsRow label="Give the purchase back" onClick={() => game.change(save => ({ ...save, unlocked: false }))} />
      <SettingsRow label="Forget everything" destructive onClick={() => void game.startAgain()} />
    </SettingsGroup>
  )
}
