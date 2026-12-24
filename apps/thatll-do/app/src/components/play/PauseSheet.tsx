import type { Tally } from './play-loop'
import { BottomSheet } from '@ld/mobile-ui'
import { secondsWords } from '@/lib/words'

/** Says out loud what the top of the screen shows, for anybody who cannot read it while they run. */
function soFar({ home, left }: Tally, count: number): string {
  const out = count - home
  const homeWords = home === 0 ? 'None home yet' : `${home} of ${count} home`
  return `${homeWords}, ${out} still out. ${left === null ? 'There’s no rush.' : `${secondsWords(left).replace(/^a/, 'A')} until dusk.`}`
}

/** The game has stopped. `onAgain` is left out of a trial, where every go counts. */
export function PauseSheet({ open, tally, count, onCarryOn, onAgain, onLeave }: {
  open: boolean
  tally: Tally
  count: number
  onCarryOn: () => void
  onAgain?: () => void
  onLeave: () => void
}) {
  return (
    <BottomSheet open={open} title="Paused" onClose={onCarryOn}>
      <div className="mx-auto flex max-w-[34rem] flex-col gap-2.5 pb-2">
        <p className="pb-2 text-lg font-medium leading-snug">{soFar(tally, count)}</p>
        <button type="button" className="btn btn-primary btn-main w-full" data-autofocus onClick={onCarryOn}>Carry on</button>
        {onAgain ? <button type="button" className="btn btn-secondary w-full" onClick={onAgain}>Start again</button> : null}
        <button type="button" className="btn btn-secondary w-full" onClick={onLeave}>Leave the field</button>
      </div>
    </BottomSheet>
  )
}
