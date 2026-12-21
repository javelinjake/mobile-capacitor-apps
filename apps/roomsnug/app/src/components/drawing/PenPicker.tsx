import { pens, penWidths } from '@ld/roomsnug-content/themes'

/** The pens, the pen sizes and Undo, under a drawing pad. */
export function PenPicker({ pen, size, canUndo, onPen, onSize, onUndo }: {
  pen: number
  size: number
  canUndo: boolean
  onPen: (pen: number) => void
  onSize: (size: number) => void
  onUndo: () => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-8 gap-1.5" role="group" aria-label="Colours">
        {pens.map((item, index) => (
          <button
            key={item.name}
            type="button"
            aria-label={`${item.name} pen`}
            aria-pressed={pen === index}
            className={`h-11 min-w-0 border-[3px] border-base-content ${pen === index ? 'outline-[3px] outline-offset-2 outline-base-content' : ''}`}
            style={{ backgroundColor: item.color, outlineStyle: pen === index ? 'solid' : undefined }}
            onClick={() => onPen(index)}
          />
        ))}
      </div>
      <div className="flex items-center gap-2" role="group" aria-label="Pen size">
        {penWidths.map((item, index) => (
          <button
            key={item.name}
            type="button"
            aria-label={`${item.name} pen size`}
            aria-pressed={size === index}
            className={`ld-box flex h-11 w-11 items-center justify-center ${size === index ? 'bg-neutral text-neutral-content' : ''}`}
            onClick={() => onSize(index)}
          >
            <span className="rounded-full bg-current" style={{ width: 6 + index * 6, height: 6 + index * 6 }} />
          </button>
        ))}
        <button type="button" className="ld-box ml-auto min-h-11 px-3 text-sm font-bold" aria-disabled={!canUndo || undefined} onClick={onUndo}>Undo</button>
      </div>
    </div>
  )
}
