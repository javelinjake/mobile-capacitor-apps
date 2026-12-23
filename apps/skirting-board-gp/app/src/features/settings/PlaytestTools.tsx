import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { nextTrack, ROOM_IDS, roomsReached } from '@ld/skirting-board-gp-core'
import { useEffect, useState } from 'react'
import { ROOM_LABEL } from '@/lib/career/words'
import { BALANCE, CAREER, game } from '@/lib/game/game'
import { atRoom } from '@/lib/game/playtest'
import { useGame } from '@/lib/game/use-game'
import { useHouse } from '@/lib/house-context'

const MINUTE = 60_000
const HOUR = 60 * MINUTE

/** Playtest tools: move time on, hand over coins, and read the frame rate. Only in the playtest build. */
export default function PlaytestTools() {
  const { stage } = useHouse()
  const [fps, setFps] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setFps(stage?.fps() ?? 0), 1000)
    return () => clearInterval(timer)
  }, [stage])

  const { economy } = useGame().save
  const next = nextTrack(economy, BALANCE)
  const room = ROOM_IDS[roomsReached(economy, BALANCE).length]

  return (
    <SettingsGroup label="Playtest tools" footer="Only in the playtest build. Time added here is paid like time away.">
      <SettingsRow label="Frame rate" value={stage ? `${fps} fps` : 'No 3D on this phone'} />
      <SettingsRow label="Add 60 seconds" onClick={() => void game.advance(MINUTE)} />
      <SettingsRow label="Add 1 hour" onClick={() => void game.advance(HOUR)} />
      <SettingsRow label="Add 24 hours" onClick={() => void game.advance(24 * HOUR)} />
      {next ? <SettingsRow label="Coins for the next track" description="Then build it yourself." onClick={() => game.grant(Math.max(0, next.price - economy.coins))} /> : null}
      {room ? <SettingsRow label={`Skip to the ${ROOM_LABEL[room].toLowerCase()}`} description="With a team ready for its first race." onClick={() => game.replace(now => atRoom(now, BALANCE, CAREER, room))} /> : null}
    </SettingsGroup>
  )
}
