import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { finishWedding, pickUpWhereLeft } from '@ld/not-next-to-keith-core'
import { useState } from 'react'
import { skipDays, today } from '@/lib/clock'
import { game } from '@/lib/save/game'
import { findWedding } from '@/lib/weddings'

/** Finishes the daily for whatever day the game thinks it is, as if the player had. */
async function solveToday() {
  const wedding = await findWedding(today())
  if (wedding)
    game.change(save => finishWedding(save, wedding, { ...pickUpWhereLeft(save, wedding), keithMoves: 6, seconds: 252 }, today()))
}

/** Playtest tools: skip a day, finish today's wedding, start again. Only in the playtest build. */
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
      <SettingsRow label="Finish today’s wedding" onClick={() => void solveToday()} />
      <SettingsRow label="Give the purchase back" onClick={() => game.change(save => ({ ...save, noAds: false }))} />
      <SettingsRow label="Forget everything" destructive onClick={() => void game.startAgain()} />
    </SettingsGroup>
  )
}
