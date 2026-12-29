import type { Save } from '@ld/flea-market-core'
import { FREE_JOBS, JOBS, keyOf, PEOPLE, THINGS } from '@ld/flea-market-core'
import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { useState } from 'react'
import { skipDays, today, untilSunday } from '@/lib/clock'
import { game } from '@/lib/save/game'

const SOME_MONEY = 500

/** Changing the hall in the middle of a day would leave the stall the wrong size, so the day goes. */
const withJobs = (jobsDone: number) => (save: Save): Save => ({ ...save, jobsDone, today: null, facing: null, night: null, unlocked: save.unlocked || jobsDone > FREE_JOBS, openedOn: jobsDone === JOBS.length ? save.day : null })

function everythingMet(save: Save): Save {
  return {
    ...save,
    found: THINGS.map(keyOf),
    soldTo: Object.fromEntries(PEOPLE.map(({ id }) => [id, 1])),
  }
}

/** Playtest tools: get to a Sunday, add money, do jobs, start again. Only in the playtest build. */
export default function PlaytestTools() {
  const [day, setDay] = useState(today)

  function skip(days: number) {
    skipDays(days)
    setDay(today())
  }

  return (
    <SettingsGroup label="Playtest tools" footer="Only in the playtest build. Days skipped are put back when the app is closed.">
      <SettingsRow label="The game thinks it’s" value={day} />
      <SettingsRow label="Skip to the next Sunday" onClick={() => skip(untilSunday())} />
      <SettingsRow label="Have this Sunday’s go again" onClick={() => game.change(save => ({ ...save, fairs: {} }))} />
      <SettingsRow label={`Put £${SOME_MONEY} by`} onClick={() => game.change(save => ({ ...save, pot: save.pot + SOME_MONEY }))} />
      <SettingsRow label="Do the next job for nothing" onClick={() => game.change(save => save.jobsDone < JOBS.length ? withJobs(save.jobsDone + 1)(save) : save)} />
      <SettingsRow label="Do all the free jobs" onClick={() => game.change(withJobs(FREE_JOBS))} />
      <SettingsRow label="Do everything but the doors" onClick={() => game.change(withJobs(JOBS.length - 1))} />
      <SettingsRow label="Meet everybody, find everything" onClick={() => game.change(everythingMet)} />
      <SettingsRow label="Give the purchase back" onClick={() => game.change(save => ({ ...save, unlocked: false, offered: false, freeFair: null }))} />
      <SettingsRow label="Forget everything" destructive onClick={() => void game.startAgain()} />
    </SettingsGroup>
  )
}
