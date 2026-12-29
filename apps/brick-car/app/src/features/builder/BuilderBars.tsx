import type { CarDocument, CompileResult, PlacementSide, StrengthReport } from '@ld/brick-car-core'
import type { ReactNode } from 'react'
import type { ScreenDirection } from '@/lib/engine/aim'
import type { ViewPreset } from '@/lib/engine/builder-stage'
import { useState } from 'react'
import { ColourPicker } from '@/components/ColourPicker'
import { Icon } from '@/components/Icon'
import { useEditor } from '@/stores/editor.store'
import { FreePanel } from './FreePanel'
import { PlacePad } from './PlacePad'
import { WheelSwap } from './WheelSwap'

export interface Tip {
  text: string
  tone?: 'error'
  action?: { label: string, run: () => void }
}

interface Props {
  car: CarDocument
  compiled: CompileResult | null
  strength: StrengthReport | null
  weakShown: boolean
  onWeak: () => void
  tip: Tip | null
  /** Set while a piece is held. */
  placing: { ready: boolean, side: PlacementSide, bothSides: boolean } | null
  pickerOpen: boolean
  setPickerOpen: (open: boolean) => void
  onBack: () => void
  onDrive: () => void
  onView: (preset: ViewPreset) => void
  onRemove: (ids: string[]) => void
  onNudge: (direction: ScreenDirection) => void
  onPlace: () => void
  buildMode: 'easy' | 'free'
  onMode: (mode: 'easy' | 'free') => void
  multi: boolean
  onMulti: (on: boolean) => void
  paired: boolean
  onPaired: (on: boolean) => void
}

const VIEWS: Array<{ id: ViewPreset, label: string }> = [
  { id: 'three-quarter', label: 'Corner' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'top', label: 'Above' },
  { id: 'under', label: 'Below' },
]

/** Room the controls take from the 3D view (pixels), so the car is centred in the rest. */
export const TOP_BAR_PX = 56
export const PAD_PX = 168

const saveLabels = { saved: 'Saved ✓', saving: 'Saving…', error: 'Not saved' }

/** Everything drawn over the 3D view. Only what fits the moment shows: a held piece, a selected one, or neither. */
export function BuilderBars(props: Props) {
  const editor = useEditor()
  const [viewsOpen, setViewsOpen] = useState(false)
  // Short phone screens start with the Free tools folded away, so the car stays in view.
  const [toolsOpen, setToolsOpen] = useState(() => window.innerHeight >= 520)
  const { car, placing, tip } = props
  const hasSelection = editor.selection.length > 0 && !placing
  const pickColour = (id: string) => {
    editor.setColour(id)
    if (hasSelection)
      editor.run({ type: 'paint', ids: editor.selection, colour: id })
    props.setPickerOpen(false)
  }
  const toggleColour = () => props.setPickerOpen(!props.pickerOpen)

  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-1.5 p-1.5" style={{ paddingTop: 'max(0.375rem, var(--safe-top))', paddingRight: 'max(0.375rem, var(--safe-right))' }}>
        <button type="button" className="btn-nav btn-icon pointer-events-auto !min-h-11" onClick={props.onBack} aria-label="Back to garage"><Icon name="home" /></button>
        <button type="button" className="btn-nav btn-icon pointer-events-auto !min-h-11" onClick={editor.undo} disabled={!editor.history?.past.length} aria-label="Undo"><Icon name="undo" /></button>
        <button type="button" className="btn-nav btn-icon pointer-events-auto !min-h-11" onClick={editor.redo} disabled={!editor.history?.future.length} aria-label="Redo"><Icon name="redo" /></button>
        <div className="min-w-0 flex-1 text-center font-display leading-tight" style={{ textShadow: '0 1px 3px rgb(0 0 0 / 0.6)' }}>
          <div className="truncate text-base">{car.name}</div>
          <div className={`truncate text-[0.65rem] ${editor.saveState === 'error' ? 'text-error' : ''}`} data-testid="save-state">{saveLabels[editor.saveState]}</div>
        </div>
        <div className="pointer-events-auto flex" role="radiogroup" aria-label="Build mode">
          {(['easy', 'free'] as const).map(mode => (
            <button key={mode} type="button" role="radio" aria-checked={props.buildMode === mode} onClick={() => props.onMode(mode)} className={`btn-nav !min-h-11 !px-2.5 !text-xs ${mode === 'easy' ? '!rounded-r-none' : '!rounded-l-none'}`}>
              {mode === 'easy' ? 'Easy' : 'Free'}
            </button>
          ))}
        </div>
        <button type="button" className="btn-go pointer-events-auto !min-h-11 !px-4 !text-lg" onClick={props.onDrive}>Drive »</button>
      </div>

      {props.buildMode === 'free' && !placing && (
        <div className="pointer-events-none absolute top-16 flex max-h-[calc(100%-9.5rem)] flex-col items-end gap-1" style={{ right: 'max(0.5rem, var(--safe-right))' }}>
          <button type="button" className="btn-nav pointer-events-auto !min-h-9 !px-3 !text-xs" aria-expanded={toolsOpen} onClick={() => setToolsOpen(!toolsOpen)}>{toolsOpen ? 'Hide tools' : 'Tools'}</button>
          {toolsOpen && <div className="pointer-events-auto min-h-0 overflow-y-auto"><FreePanel car={car} compiled={props.compiled} multi={props.multi} onMulti={props.onMulti} /></div>}
        </div>
      )}

      <div className="pointer-events-none absolute bottom-0 left-0 flex max-w-full flex-col items-start gap-1.5 p-1.5" style={{ paddingBottom: 'max(0.375rem, var(--safe-bottom))', right: hasSelection || placing ? `calc(${PAD_PX}px + var(--safe-right))` : 0 }}>
        {tip && (
          <div className={`panel flex max-w-full items-center gap-2 px-3 py-1.5 text-sm font-bold leading-snug ${tip.tone === 'error' ? '!border-error' : ''}`} role="status">
            {tip.text}
            {tip.action && <button type="button" className="btn-nav pointer-events-auto !min-h-9 shrink-0 !px-2 !text-[0.65rem]" onClick={tip.action.run}>{tip.action.label}</button>}
          </div>
        )}
        {!placing && <div className="max-w-full"><WheelSwap car={car} paired={props.paired} onPaired={props.onPaired} /></div>}
        {!placing && !hasSelection && (
          <div className="flex flex-wrap items-end gap-1.5">
            <button type="button" className="btn-nav pointer-events-auto !min-h-11 !gap-1.5 !px-3 !text-xs" aria-expanded={viewsOpen} onClick={() => setViewsOpen(!viewsOpen)}>
              <Icon name="eye" className="h-5 w-5" />
              View
            </button>
            {viewsOpen
              ? VIEWS.map(view => <button key={view.id} type="button" className="btn-nav pointer-events-auto !min-h-11 !px-2.5 !text-xs" onClick={() => props.onView(view.id)}>{view.label}</button>)
              : props.strength && <Strength report={props.strength} shown={props.weakShown} onToggle={props.onWeak} />}
          </div>
        )}
      </div>

      {(placing || hasSelection) && (
        <div className="pointer-events-none absolute bottom-0 right-0 flex flex-col items-end p-1.5" style={{ paddingBottom: 'max(0.375rem, var(--safe-bottom))', paddingRight: 'max(0.5rem, var(--safe-right))' }}>
          {placing
            ? (
                <PlacePad
                  ready={placing.ready}
                  side={placing.side}
                  bothSides={placing.bothSides}
                  onSide={editor.setSide}
                  pairOn={editor.mirror}
                  onPair={editor.setMirror}
                  colourOpen={props.pickerOpen}
                  onColour={toggleColour}
                  onTurn={editor.rotatePending}
                  onNudge={props.onNudge}
                  onPlace={props.onPlace}
                  onDone={() => editor.choose(null)}
                />
              )
            : (
                <div className="pointer-events-auto grid w-[9.75rem] grid-cols-2 gap-1.5">
                  <Tool icon="turn" label="Turn" onClick={() => editor.run({ type: 'rotate', ids: editor.selection, turns: 1 })} />
                  <Tool icon="colour" label="Colour" pressed={props.pickerOpen} onClick={toggleColour} />
                  {editor.selection.length <= 2 && <Tool icon="lift" label="Pick up" onClick={() => editor.pickUp(editor.selection)} />}
                  <Tool icon="bin" label="Delete" onClick={() => props.onRemove(editor.selection)} />
                </div>
              )}
        </div>
      )}

      {props.pickerOpen && (placing || hasSelection) && (
        <div className="pointer-events-auto absolute bottom-1.5 max-h-[calc(100%-4rem)]" style={{ right: `calc(${PAD_PX}px + var(--safe-right))` }}>
          <ColourPicker value={editor.colour} onPick={pickColour} />
        </div>
      )}
      {props.compiled && !props.compiled.ok && <span className="sr-only">{props.compiled.problems[0]?.message}</span>}
    </>
  )
}

function Tool({ icon, label, pressed, onClick }: { icon: 'turn' | 'colour' | 'lift' | 'bin', label: string, pressed?: boolean, onClick: () => void }): ReactNode {
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick} className={`btn-nav !min-h-14 flex-col !gap-0.5 !px-1 !text-[0.65rem] ${icon === 'bin' ? '!border-error' : ''}`}>
      <Icon name={icon} className="h-6 w-6" />
      {label}
    </button>
  )
}

/** How hard a crash the car can take, out of five. Pressing it outlines the pieces that come off first. */
function Strength({ report, shown, onToggle }: { report: StrengthReport, shown: boolean, onToggle: () => void }) {
  return (
    <button type="button" className="btn-nav pointer-events-auto !min-h-11 !gap-1.5 !px-3 !text-xs" aria-pressed={shown} aria-label={`Strength ${report.stars} out of 5. Show the weak spots`} onClick={onToggle}>
      <Icon name="shield" className="h-5 w-5" />
      Strength
      <span className="text-sm not-italic tracking-tight" aria-hidden>
        {'★'.repeat(report.stars)}
        <span className="opacity-40">{'★'.repeat(5 - report.stars)}</span>
      </span>
    </button>
  )
}
