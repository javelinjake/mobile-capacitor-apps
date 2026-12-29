import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { useEffect, useState } from 'react'
import { festival } from '@/lib/game/game'
import { useScreen } from '@/lib/stage-context'

/** Playtest tools: the frame rate, money, and every field without earning it. Only in the playtest build. */
export default function PlaytestTools() {
  const { stage } = useScreen()
  const [fps, setFps] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setFps(stage?.fps() ?? 0), 1000)
    return () => clearInterval(timer)
  }, [stage])

  return (
    <SettingsGroup label="Playtest tools" footer="Only in the playtest build.">
      <SettingsRow label="Frame rate" value={`${fps} fps`} />
      <SettingsRow
        label="Add £5,000"
        description="To the weekend you’re in."
        onClick={() => festival.tamper((save) => {
          if (save.weekend)
            save.weekend.money += 5000
          return save
        })}
      />
      <SettingsRow label="Open all three fields" onClick={() => festival.tamper(save => ({ ...save, career: { ...save.career, fields: [0, 1, 2] } }))} />
      <SettingsRow label="Explain everything again" description="Shows the first-time hints once more." onClick={() => festival.tamper(save => ({ ...save, career: { ...save.career, learned: [] } }))} />
    </SettingsGroup>
  )
}
