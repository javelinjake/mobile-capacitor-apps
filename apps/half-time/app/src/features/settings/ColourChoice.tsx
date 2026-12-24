import { useId } from 'react'
import { changeSettings, useSettings } from '@/lib/save/game'

const STRIPES = [
  { place: 'far below', colour: 'bg-alarm' },
  { place: 'below', colour: 'bg-drifting' },
  { place: 'middle', colour: 'bg-steady' },
  { place: 'above', colour: 'bg-drifting' },
  { place: 'far above', colour: 'bg-alarm' },
]

const SETS = [
  { name: 'Classic', colourSafe: false },
  { name: 'Colour-safe', colourSafe: true },
]

/** The dial's five bands in each set of colours. Changing it here changes everything at once. */
export function ColourChoice() {
  const { colourSafe } = useSettings()
  const group = useId()
  return (
    <fieldset className="shrink-0 rounded-[1.375rem] bg-white p-4">
      <legend className="float-left mb-2.5 text-lg font-bold leading-tight">Colours</legend>
      <div className="clear-both grid grid-cols-2 gap-3">
        {SETS.map(set => (
          <label key={set.name} className="flex cursor-pointer flex-col gap-[0.4375rem] text-base font-semibold">
            <span aria-hidden="true" data-colours={set.colourSafe ? 'safe' : 'classic'} className="flex overflow-hidden rounded-[0.625rem]">
              {STRIPES.map(({ place, colour }) => <span key={place} className={`h-[1.625rem] flex-1 ${colour}`} />)}
            </span>
            <span className="flex min-h-8 items-center gap-2">
              <input type="radio" name={group} className="radio radio-primary" checked={colourSafe === set.colourSafe} onChange={() => changeSettings({ colourSafe: set.colourSafe })} />
              {set.name}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
