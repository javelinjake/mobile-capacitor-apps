import type { CarDocument } from '@ld/brick-car-core'
import { getDefinition, partsIn } from '@ld/brick-car-core'
import { partThumbnail } from '@/lib/engine/thumbnails'
import { useEditor } from '@/stores/editor.store'

/**
 * Change the wheels of an axle together. Selecting one wheel in Easy Build selects its whole axle, so the outlines
 * show exactly which wheels will change; "Just this one" breaks the pair. A swap that does not fit changes nothing.
 */
export function WheelSwap({ car, paired, onPaired }: { car: CarDocument, paired: boolean, onPaired: (on: boolean) => void }) {
  const editor = useEditor()
  const wheels = editor.selection.filter(id => getDefinition(car.instances.find(instance => instance.id === id)?.defId ?? '')?.wheel)
  if (wheels.length === 0)
    return null
  const current = new Set(wheels.map(id => car.instances.find(instance => instance.id === id)?.defId))

  return (
    <div className="panel pointer-events-auto flex flex-col gap-1 p-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-extrabold">{wheels.length === 1 ? 'Change this wheel' : `Change these ${wheels.length} wheels`}</span>
        <button type="button" className="btn-nav !min-h-8 !px-2 !text-xs" aria-pressed={!paired} onClick={() => onPaired(!paired)}>{paired ? 'Just this one' : 'Both sides'}</button>
      </div>
      <div className="flex gap-1">
        {partsIn('wheel').map(part => (
          <button
            key={part.id}
            type="button"
            aria-label={part.label}
            aria-pressed={current.size === 1 && current.has(part.id)}
            onClick={() => editor.run({ type: 'swap-wheels', ids: wheels, defId: part.id })}
            className={`flex w-14 flex-col items-center rounded-lg border-2 p-0.5 ${current.size === 1 && current.has(part.id) ? 'border-success' : 'border-secondary/40'}`}
          >
            <img src={partThumbnail(part, 'yellow')} alt="" className="h-7 w-10 object-contain" />
            <span className="text-[0.6rem] font-bold leading-tight">{part.label.replace('Wheel ', '')}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
