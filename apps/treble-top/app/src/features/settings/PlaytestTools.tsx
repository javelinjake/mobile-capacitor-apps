import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { matById, MATS } from '@ld/treble-top-core'
import { useState } from 'react'
import { skipDays, today } from '@/lib/clock'
import { game } from '@/lib/save/game'

/** Playtest tools: move the date on, open the pubs, fill the cabinet, start again. Only in the playtest build. */
export default function PlaytestTools() {
  const [day, setDay] = useState(today)

  function skipOne() {
    skipDays(1)
    setDay(today())
  }

  function winTheMatch() {
    game.change(save => save.play
      ? { ...save, play: { ...save.play, game: { ...save.play.game, match: { ...save.play.game.match, score: save.play.game.match.target - 1 } } } }
      : save)
  }

  return (
    <SettingsGroup label="Playtest tools" footer="Only in the playtest build. Days skipped are put back when the app is closed.">
      <SettingsRow label="The game thinks it’s" value={day} />
      <SettingsRow label="Skip to tomorrow" onClick={skipOne} />
      <SettingsRow label="Play tonight’s run again" onClick={() => game.change(({ nights: { [today()]: _, ...nights }, ...save }) => ({ ...save, nights }))} />
      <SettingsRow label="Next dart wins this match" onClick={winTheMatch} />
      <SettingsRow label="Open every pub" onClick={() => game.change(save => ({ ...save, unlocked: true }))} />
      <SettingsRow label="Give the purchase back" onClick={() => game.change(save => ({ ...save, unlocked: false, offered: false }))} />
      <SettingsRow label={`Find every mat, down to ${matById(MATS.at(-1)!.id).name}`} onClick={() => game.change(save => ({ ...save, cabinet: { ...save.cabinet, mats: MATS.map(({ id }) => id) } }))} />
      <SettingsRow label="Forget everything" destructive onClick={() => void game.startAgain()} />
    </SettingsGroup>
  )
}
