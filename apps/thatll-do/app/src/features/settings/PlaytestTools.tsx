import type { FieldRecord } from '@ld/thatll-do-core'
import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { FIELDS, flockBy } from '@ld/thatll-do-core'
import { useState } from 'react'
import { skipDays, today } from '@/lib/clock'
import { game } from '@/lib/save/game'

/** A flock that has been through this many fields and lost nobody. */
function getTo(field: number) {
  const fields = Object.fromEntries(FIELDS.slice(0, field - 1).map(({ id }): [string, FieldRecord] => [String(id), { stars: 2, best: 60, arrived: flockBy(id) }]))
  game.change(({ last: _, ...save }) => ({ ...save, fields, flock: flockBy(field - 1), fellOpen: field > 20, seen: { howToRun: true, distance: true } }))
}

/** Playtest tools: skip days, go to a later field, give things back. Only in the playtest build. */
export default function PlaytestTools() {
  const [day, setDay] = useState(today)

  function skip(days: number) {
    skipDays(days)
    setDay(today())
  }

  return (
    <SettingsGroup label="Playtest tools" footer="Only in the playtest build. Days skipped are put back when the app is closed.">
      <SettingsRow label="The game thinks it’s" value={day} />
      <SettingsRow label="Skip to tomorrow" onClick={() => skip(1)} />
      <SettingsRow label="Skip a week, to the next trial" onClick={() => skip(7)} />
      <SettingsRow label="Go to field 11" onClick={() => getTo(11)} />
      <SettingsRow label="Go to field 21" onClick={() => getTo(21)} />
      <SettingsRow label="Go to field 30" onClick={() => getTo(30)} />
      <SettingsRow label="Give the purchases back" onClick={() => game.change(save => ({ ...save, owned: [], neighbour: { uses: 0, offered: false } }))} />
      <SettingsRow label="Forget everything" destructive onClick={() => void game.startAgain()} />
    </SettingsGroup>
  )
}
