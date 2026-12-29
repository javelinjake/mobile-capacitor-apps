import type { PlacementSide } from '@ld/brick-car-core'
import type { ScreenDirection } from '@/lib/engine/aim'
import { Icon } from '@/components/Icon'

interface Props {
  /** Whether the piece is showing on the car, so it can be put down. */
  ready: boolean
  side: PlacementSide
  bothSides: boolean
  onSide: (side: PlacementSide) => void
  pairOn: boolean
  onPair: (on: boolean) => void
  colourOpen: boolean
  onColour: () => void
  onTurn: () => void
  onNudge: (direction: ScreenDirection) => void
  onPlace: () => void
  onDone: () => void
}

/**
 * The controls while a piece is held, under the right thumb: arrows that move it one stud at a time as seen on
 * screen, turn, colour, and one big button to click it on.
 */
export function PlacePad(props: Props) {
  const arrow = (direction: ScreenDirection, label: string) => (
    <button type="button" className="btn-nav btn-icon" aria-label={label} onClick={() => props.onNudge(direction)}><Icon name={direction} /></button>
  )
  return (
    <div className="pointer-events-auto flex w-[9.75rem] flex-col gap-1.5">
      {props.bothSides && (
        <div className="flex" role="radiogroup" aria-label="Which side">
          {([['top', 'On top'], ['under', 'Under']] as const).map(([side, label]) => (
            <button key={side} type="button" role="radio" aria-checked={props.side === side} onClick={() => props.onSide(side)} className={`btn-nav !min-h-11 flex-1 !px-1 !text-xs ${side === 'top' ? '!rounded-r-none' : '!rounded-l-none'}`}>{label}</button>
          ))}
        </div>
      )}
      <div className="flex gap-1.5">
        <button type="button" role="switch" aria-checked={props.pairOn} className="btn-nav !min-h-11 flex-1 !gap-1.5 !px-1 !text-xs" onClick={() => props.onPair(!props.pairOn)}>
          <Icon name="pair" className="h-5 w-5" />
          Both sides
        </button>
        <button type="button" className="btn-nav btn-icon !min-h-11 !w-11" aria-label="Put the piece away" onClick={props.onDone}><Icon name="close" className="h-5 w-5" /></button>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        <button type="button" className="btn-nav btn-icon" aria-label="Turn" onClick={props.onTurn}><Icon name="turn" /></button>
        {arrow('up', 'Move away')}
        <button type="button" className="btn-nav btn-icon" aria-label="Colour" aria-pressed={props.colourOpen} onClick={props.onColour}><Icon name="colour" /></button>
        {arrow('left', 'Move left')}
        {arrow('down', 'Move closer')}
        {arrow('right', 'Move right')}
      </div>
      <button type="button" className="btn-go !min-h-14 !px-2 !text-2xl" disabled={!props.ready} onClick={props.onPlace}>Place</button>
    </div>
  )
}
