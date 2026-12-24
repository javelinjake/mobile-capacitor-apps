import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { houseWon, nextTrack, placeOf, roomsHere, roomsReached } from '@ld/skirting-board-gp-core'
import { useEffect, useState } from 'react'
import { placeLabel } from '@/lib/career/words'
import { game } from '@/lib/game/game'
import { atLastRace, atRoom } from '@/lib/game/playtest'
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
  const { house, balance } = placeOf(economy)
  const next = nextTrack(economy, balance)
  const room = roomsHere(balance)[roomsReached(economy, balance).length]

  return (
    <SettingsGroup label="Playtest tools" footer="Only in the playtest build. Time added here is paid like time away.">
      <SettingsRow label="Frame rate" value={stage ? `${fps} fps` : 'No 3D on this phone'} />
      <SettingsRow label="Add 60 seconds" onClick={() => void game.advance(MINUTE)} />
      <SettingsRow label="Add 1 hour" onClick={() => void game.advance(HOUR)} />
      <SettingsRow label="Add 24 hours" onClick={() => void game.advance(24 * HOUR)} />
      {next ? <SettingsRow label="Coins for the next track" description="Then build it yourself." onClick={() => game.grant(Math.max(0, next.price - economy.coins))} /> : null}
      {room ? <SettingsRow label={`Skip to the ${placeLabel(room, house).toLowerCase()}`} description="With a team ready for its first race." onClick={() => game.replace(now => atRoom(now, room))} /> : null}
      {houseWon(economy) ? null : <SettingsRow label="Win this house" description="Silver in every race left. Then go on to the next house yourself." onClick={() => game.replace(atLastRace)} />}
    </SettingsGroup>
  )
}
