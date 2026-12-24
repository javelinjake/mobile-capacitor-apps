import { PlayCard } from './PlayCard'

/** Everything that can be done to a paused day. A daily grid is one go, so it has no Again, and leaving keeps it. */
export function PauseMenu({ isDaily, onCarryOn, onAgain, onPower, onLeave }: {
  isDaily: boolean
  onCarryOn: () => void
  onAgain: () => void
  onPower: () => void
  onLeave: () => void
}) {
  return (
    <PlayCard title="Paused" onClose={onCarryOn}>
      <button type="button" className="btn btn-secondary btn-main mt-1.5 w-full" data-autofocus onClick={onCarryOn}>Carry on</button>
      {isDaily ? null : <button type="button" className="btn btn-neutral w-full" onClick={onAgain}>Again</button>}
      <button type="button" className="btn btn-neutral w-full" onClick={onPower}>Your power</button>
      <button type="button" className="btn btn-ghost w-full" onClick={onLeave}>{isDaily ? 'Finish it later' : 'Leave'}</button>
    </PlayCard>
  )
}
