import type { Save, Side } from '@ld/any-other-business-core'
import { decideMotion, ENDING_IDS, isInTheChair, MOTIONS, nextPage, REGULAR_IDS, stand } from '@ld/any-other-business-core'
import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { game } from '@/lib/save/game'

/** Votes through a meeting, one way then the other, and stops at its minutes. */
function skipMeeting(save: Save): Save {
  let skipped = isInTheChair(save) ? save : stand(MOTIONS, save, 1974)
  while (isInTheChair(skipped) && skipped.term!.showing !== 'motion')
    skipped = nextPage(MOTIONS, skipped)
  while (isInTheChair(skipped) && skipped.term!.showing === 'motion') {
    const side: Side = skipped.term!.count % 2 === 0 ? 'yes' : 'no'
    skipped = decideMotion(MOTIONS, skipped, side)
  }
  return skipped
}

/** Fills the meter that needs least help, so the next vote or two ends the term. */
function nearlyOver(save: Save): Save {
  return isInTheChair(save) ? { ...save, term: { ...save.term!, meters: { ...save.term!.meters, ducks: 97 } } } : save
}

/** Playtest tools: skip a meeting, end a term, find everything, start again. Only in the playtest build. */
export default function PlaytestTools() {
  return (
    <SettingsGroup label="Playtest tools" footer="Only in the playtest build.">
      <SettingsRow label="Skip to the end of this meeting" onClick={() => game.change(skipMeeting)} />
      <SettingsRow label="Let the ducks nearly win" onClick={() => game.change(nearlyOver)} />
      <SettingsRow label="Find every ending and regular" onClick={() => game.change(save => ({ ...save, endings: [...ENDING_IDS], regularsMet: [...REGULAR_IDS] }))} />
      <SettingsRow label="Give the purchase back" onClick={() => game.change(save => ({ ...save, bought: false }))} />
      <SettingsRow label="Forget everything" destructive onClick={() => void game.startAgain()} />
    </SettingsGroup>
  )
}
