import type { CarDocument, CompileResult, DriveProblem } from '@ld/brick-car-core'
import type { ViewPreset } from '@/lib/engine/builder-stage'
import { useState } from 'react'
import { useEditor } from '@/stores/editor.store'
import { ColourPicker } from './ColourPicker'
import { FreePanel } from './FreePanel'
import { WheelSwap } from './WheelSwap'

interface Props {
  car: CarDocument
  compiled: CompileResult | null
  warnings: DriveProblem[]
  loose: string[]
  candidates: number
  pickerOpen: boolean
  setPickerOpen: (open: boolean) => void
  onBack: () => void
  onDrive: () => void
  onView: (preset: ViewPreset) => void
  onRemove: (ids: string[]) => void
  onCycle: (direction: 1 | -1) => void
  onPlaceFocused: () => void
  onRetrySave: () => void
  buildMode: 'easy' | 'free'
  coach: string | null
  onSkipTips: () => void
  onMode: (mode: 'easy' | 'free') => void
  multi: boolean
  onMulti: (on: boolean) => void
  paired: boolean
  onPaired: (on: boolean) => void
}

const VIEWS: Array<{ id: ViewPreset, label: string }> = [
  { id: 'three-quarter', label: '3/4' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'top', label: 'Top' },
]

/** Everything drawn over the 3D view: the top bar, the camera shortcuts, the tools for what is selected, and tips. */
export function BuilderBars(props: Props) {
  const editor = useEditor()
  // Short phone screens start with the Free tools folded away, so the car stays in view.
  const [toolsOpen, setToolsOpen] = useState(() => window.innerHeight >= 520)
  const { car, compiled, warnings, loose } = props
  const hasSelection = editor.selection.length > 0
  const pickColour = (id: string) => {
    editor.setColour(id)
    if (hasSelection)
      editor.run({ type: 'paint', ids: editor.selection, colour: id })
  }
  const placing = editor.chosen !== null
  const saveLabel = editor.saveState === 'saved' ? 'Saved ✓' : editor.saveState === 'saving' ? 'Saving…' : 'Couldn’t save'
  const tip = editor.issue?.message
    ?? (placing && props.candidates === 0 ? 'No spot for this piece. Try turning it.' : null)
    ?? (placing ? 'Tap a glowing spot' : null)
    ?? (warnings[0]?.message ?? null)
    ?? (loose.length > 0 ? 'Loose pieces are outlined in amber' : null)
    ?? props.coach

  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2 p-2" style={{ paddingTop: 'max(0.5rem, var(--safe-top))', paddingLeft: 'max(0.5rem, var(--safe-left))', paddingRight: 'max(0.5rem, var(--safe-right))' }}>
        <button type="button" className="btn-nav pointer-events-auto" onClick={props.onBack} aria-label="Back to garage">Garage</button>
        <div className="panel pointer-events-auto min-w-0 flex-1 truncate px-3 py-1.5 text-center font-display text-lg">{car.name}</div>
        <div className="pointer-events-auto flex" role="radiogroup" aria-label="Build mode">
          {(['easy', 'free'] as const).map(mode => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={props.buildMode === mode}
              onClick={() => props.onMode(mode)}
              className={`btn-nav !min-h-10 !px-3 !text-sm ${mode === 'easy' ? '!rounded-r-none' : '!rounded-l-none'} ${props.buildMode === mode ? '!bg-secondary !text-secondary-content' : ''}`}
            >
              {mode === 'easy' ? 'Easy' : 'Free'}
            </button>
          ))}
        </div>
        <button type="button" className="btn-nav pointer-events-auto !px-3 !text-sm" onClick={editor.undo} disabled={!editor.history?.past.length} aria-label="Undo">Undo</button>
        <button type="button" className="btn-nav pointer-events-auto !px-3 !text-sm" onClick={editor.redo} disabled={!editor.history?.future.length} aria-label="Redo">Redo</button>
        <button
          type="button"
          className={`btn-nav pointer-events-auto text-sm ${editor.saveState === 'error' ? '!border-error !text-error' : ''}`}
          onClick={editor.saveState === 'error' ? props.onRetrySave : undefined}
          aria-live="polite"
        >
          {editor.saveState === 'error' ? 'Retry save' : saveLabel}
        </button>
        <button type="button" className="btn-go pointer-events-auto !min-h-12 !px-5 !text-xl" onClick={props.onDrive}>Drive »</button>
      </div>

      {props.buildMode === 'free' && (
        <div className="pointer-events-none absolute right-2 top-14 flex max-h-[calc(100%-9.5rem)] flex-col items-end gap-1" style={{ right: 'max(0.5rem, var(--safe-right))' }}>
          <button type="button" className="btn-nav pointer-events-auto !min-h-8 !px-3 !text-xs" aria-expanded={toolsOpen} onClick={() => setToolsOpen(!toolsOpen)}>{toolsOpen ? 'Hide tools' : 'Tools'}</button>
          {toolsOpen && <div className="pointer-events-auto min-h-0 overflow-y-auto"><FreePanel car={car} compiled={compiled} multi={props.multi} onMulti={props.onMulti} /></div>}
        </div>
      )}
      <div className="pointer-events-none absolute bottom-2 left-1/2 max-w-[calc(100%-14rem)] -translate-x-1/2">
        <WheelSwap car={car} paired={props.paired} onPaired={props.onPaired} />
      </div>

      <div className="pointer-events-none absolute bottom-2 left-2 flex flex-col gap-1" style={{ left: 'max(0.5rem, var(--safe-left))' }}>
        {VIEWS.map(view => (
          <button key={view.id} type="button" className="btn-nav pointer-events-auto !min-h-10 !px-3 !text-sm" onClick={() => props.onView(view.id)}>{view.label}</button>
        ))}
      </div>

      <div className="pointer-events-none absolute bottom-2 right-2 flex flex-col items-end gap-2" style={{ right: 'max(0.5rem, var(--safe-right))' }}>
        {placing && props.candidates > 1 && (
          <div className="pointer-events-auto flex gap-2">
            <button type="button" className="btn-nav !min-h-12 !px-4 text-xl" onClick={() => props.onCycle(-1)} aria-label="Previous spot">◀</button>
            <button type="button" className="btn-go !min-h-12" onClick={props.onPlaceFocused}>Place</button>
            <button type="button" className="btn-nav !min-h-12 !px-4 text-xl" onClick={() => props.onCycle(1)} aria-label="Next spot">▶</button>
          </div>
        )}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          {(placing || hasSelection) && (
            <button
              type="button"
              className="btn-nav !min-h-10 !px-4 !text-sm"
              onClick={() => placing ? editor.rotatePending() : editor.run({ type: 'rotate', ids: editor.selection, turns: 1 })}
            >
              Rotate
            </button>
          )}
          <button type="button" className="btn-nav !min-h-10 !px-4 !text-sm" aria-pressed={props.pickerOpen} onClick={() => props.setPickerOpen(!props.pickerOpen)}>Colour</button>
          {placing && (
            <button type="button" className="btn-nav !min-h-10 !px-4 !text-sm" aria-pressed={editor.mirror} onClick={() => editor.setMirror(!editor.mirror)}>
              Mirror
              {' '}
              {editor.mirror ? 'on' : 'off'}
            </button>
          )}
          {hasSelection && !placing && (
            <button type="button" className="btn-nav !min-h-10 !px-4 !text-sm !border-error !text-error" onClick={() => props.onRemove(editor.selection)}>Delete</button>
          )}
        </div>
      </div>

      {props.pickerOpen && (
        <div className="pointer-events-auto absolute bottom-2" style={{ right: 'calc(max(0.5rem, var(--safe-right)) + 6.5rem)' }}>
          <ColourPicker value={editor.colour} onPick={pickColour} />
        </div>
      )}

      {tip && (
        <div className="pointer-events-none absolute inset-x-0 top-16 flex justify-center px-4">
          <div className={`panel flex items-center gap-3 px-4 py-1.5 text-center text-base font-bold ${editor.issue ? '!border-error' : ''}`} role="status">
            {tip}
            {tip === props.coach && <button type="button" className="pointer-events-auto btn-nav !min-h-8 !px-2 !text-[0.65rem]" onClick={props.onSkipTips}>Skip tips</button>}
          </div>
        </div>
      )}
      {compiled && !compiled.ok && <span className="sr-only">{compiled.problems[0]?.message}</span>}
    </>
  )
}
