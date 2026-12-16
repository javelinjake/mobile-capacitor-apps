import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { useEffect, useState } from 'react'
import { game } from '@/lib/game/game'
import { useHouse } from '@/lib/house-context'

const MINUTE = 60_000
const HOUR = 60 * MINUTE

/** Playtest tools: move time on, fill the field, and read the frame rate. Only in the playtest build. */
export default function PlaytestTools() {
  const { stage } = useHouse()
  const [fps, setFps] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setFps(stage?.fps() ?? 0), 1000)
    return () => clearInterval(timer)
  }, [stage])

  /** Moves time on in ten-minute steps until all twenty cars are out. */
  const fillField = async () => {
    for (let step = 0; step < 72 && game.getView().save.economy.run.phase.length < 20; step++)
      await game.advance(10 * MINUTE)
  }

  return (
    <SettingsGroup label="Playtest tools" footer="Only in the playtest build. Time added here is paid like time away.">
      <SettingsRow label="Frame rate" value={stage ? `${fps} fps` : 'No 3D on this phone'} />
      <SettingsRow label="Add 60 seconds" onClick={() => void game.advance(MINUTE)} />
      <SettingsRow label="Add 1 hour" onClick={() => void game.advance(HOUR)} />
      <SettingsRow label="Add 24 hours" onClick={() => void game.advance(24 * HOUR)} />
      <SettingsRow label="Twenty cars" description="Adds time until every car is racing." onClick={() => void fillField()} />
    </SettingsGroup>
  )
}
