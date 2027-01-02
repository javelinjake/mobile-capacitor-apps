import type { DigState } from '@ld/down-tools-core'
import type { Stage } from '@/lib/scene'
import { BALANCE, courseAt, PLACES, SITES } from '@ld/down-tools-core'
import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router'
import { game } from '@/lib/game/game'
import { atCourse, nearlyThrough } from '@/lib/game/playtest'
import { PLACE_WORDS } from '@/lib/words/places'

const MINUTE = 60_000
const HOUR = 60 * MINUTE

/** Playtest tools: move time on, hand over money, go anywhere in the hole, and read the frame rate. Playtest build only. */
export default function PlaytestTools({ dig }: { dig: DigState }) {
  const { stage } = useOutletContext<{ stage: Stage | null }>()
  const [fps, setFps] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setFps(Math.round(stage?.fps() ?? 0)), 1000)
    return () => clearInterval(timer)
  }, [stage])
  const site = SITES[dig.site]!.id

  return (
    <SettingsGroup label="Playtest tools" footer="Only in the playtest build. Time added here is dug like time away.">
      <SettingsRow label="Frame rate" value={stage ? `${fps} fps` : 'No 3D on this phone'} />
      <SettingsRow label="Add 10 minutes" onClick={() => void game.advance(10 * MINUTE)} />
      <SettingsRow label="Add 8 hours" onClick={() => void game.advance(8 * HOUR)} />
      <SettingsRow label="Lots of money" description="A hundred times what you have, or £1,000." onClick={() => game.replace(now => ({ ...now, money: Math.max(1000, now.money * 100) }))} />
      <SettingsRow label="40 layers further down" description="With a crew that can about manage it." onClick={() => game.replace(now => atCourse(now, now.course + 40))} />
      {PLACES.filter(place => place.site === site).map(place => (
        <SettingsRow key={place.id} label={`Go to: ${PLACE_WORDS[place.id]!.name}`} onClick={() => game.replace(now => atCourse(now, courseAt(BALANCE, place.metres) - 4))} />
      ))}
      <SettingsRow label="Nearly through" onClick={() => game.replace(nearlyThrough)} />
    </SettingsGroup>
  )
}
