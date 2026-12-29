import type { PhotoCar } from '@ld/brick-car-core'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { colourFinish, colourHex, PALETTE, PHOTO_CAR } from '@ld/brick-car-core'
import { useRef, useState } from 'react'
import { ColourPicker } from '@/components/ColourPicker'

const nameOf = (colour: string) => PALETTE.find(({ id }) => id === colour)?.label ?? colour

const TOOLS = [['paint', 'Paint'], ['swap', 'Swap all'], ['rub', 'Rub out']] as const
const HINTS = {
  paint: 'Pick a colour and draw on the car with your finger.',
  swap: 'Pick a colour, then tap a square: every square like it changes.',
  rub: 'Draw over the squares that should not be there.',
}

interface SquaresEditorProps {
  photo: PhotoCar
  onPaint: (band: number, z: number, colour: string | null) => void
  /** Change every square of one colour to another. */
  onSwap: (from: string, to: string) => void
  onDone: () => void
}

/**
 * The car as squares, front on the left, to put right by hand. Poor light can turn a whole car the wrong colour, so
 * there is a way to change all of a colour at once as well as one square at a time.
 */
export function SquaresEditor({ photo, onPaint, onSwap, onDone }: SquaresEditorProps) {
  const [colour, setColour] = useState('red')
  const [tool, setTool] = useState<typeof TOOLS[number][0]>('paint')
  const painting = useRef<number | null>(null)

  const apply = (band: number, z: number) => {
    const now = photo.bands[band]?.[z]?.colour ?? null
    if (tool === 'swap') {
      if (now && now !== colour)
        onSwap(now, colour)
      return
    }
    const next = tool === 'rub' ? null : colour
    if (now !== next)
      onPaint(band, z, next)
  }

  const paintUnder = (event: ReactPointerEvent) => {
    const square = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-square]')
    if (!square)
      return
    const [band, z] = square.dataset.square!.split(',').map(Number) as [number, number]
    apply(band, z)
  }
  const stop = () => {
    painting.current = null
  }

  return (
    <>
      <div className="flex min-h-0 flex-1 gap-3 px-3">
        <div
          className="panel grid min-h-0 min-w-0 flex-1 touch-none gap-0.5 p-2"
          style={{ gridTemplateColumns: `repeat(${photo.length}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${PHOTO_CAR.maxBands}, minmax(0, 1fr))` }}
          role="group"
          aria-label="The car in squares, front on the left"
          onPointerDown={(event) => {
            if (painting.current !== null)
              return
            painting.current = event.pointerId
            paintUnder(event)
          }}
          onPointerMove={event => event.pointerId === painting.current && tool !== 'swap' && paintUnder(event)}
          onPointerUp={stop}
          onPointerCancel={stop}
          onPointerLeave={stop}
        >
          {Array.from({ length: PHOTO_CAR.maxBands }, (_, row) => PHOTO_CAR.maxBands - 1 - row).flatMap(band => Array.from({ length: photo.length }, (_, z) => {
            const cell = photo.bands[band]?.[z]
            return (
              <button
                key={`${band},${z}`}
                type="button"
                data-square={`${band},${z}`}
                aria-label={`Row ${band + 1}, ${z + 1} from the front: ${cell ? nameOf(cell.colour) : 'empty'}`}
                // A finger is handled above, once, for the whole grid; this is for a keyboard.
                onClick={event => event.detail === 0 && apply(band, z)}
                className="min-h-0 rounded-[3px] border border-white/15"
                style={cell ? { background: colourHex(cell.colour), opacity: cell.cover < PHOTO_CAR.solid ? 0.4 : colourFinish(cell.colour) === 'glass' ? 0.75 : 1 } : undefined}
              />
            )
          }))}
        </div>
        <div className="flex w-[18.5rem] shrink-0 flex-col gap-2">
          <div className="flex shrink-0" role="radiogroup" aria-label="Tool">
            {TOOLS.map(([id, name], index) => (
              <button key={id} type="button" role="radio" aria-checked={tool === id} onClick={() => setTool(id)} className={`btn-nav !min-h-11 flex-1 !px-1 !text-xs ${index > 0 ? '!rounded-l-none' : ''} ${index < TOOLS.length - 1 ? '!rounded-r-none' : ''}`}>{name}</button>
            ))}
          </div>
          <ColourPicker
            columns={6}
            value={tool === 'rub' ? '' : colour}
            onPick={(id) => {
              setColour(id)
              if (tool === 'rub')
                setTool('paint')
            }}
          />
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 px-3 py-2">
        <p className="text-sm font-semibold opacity-85" role="status">{HINTS[tool]}</p>
        <button type="button" className="btn-go" onClick={onDone}>Done</button>
      </div>
    </>
  )
}
