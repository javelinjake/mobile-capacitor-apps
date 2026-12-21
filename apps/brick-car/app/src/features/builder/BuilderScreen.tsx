import type { BuilderPick, ViewPreset } from '@/lib/engine/builder-stage'
import { compileVehicle, detachedByRemoving, findPlacements, getDefinition, looseInstanceIds } from '@ld/brick-car-core'
import { useAppState } from '@ld/native/react'
import { ConfirmDialog } from '@ld/ui'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Modal } from '@/components/Modal'
import { play } from '@/lib/audio/sounds'
import { createAutosave } from '@/lib/autosave'
import { BuilderStage } from '@/lib/engine/builder-stage'
import { buzz } from '@/lib/feedback'
import { saveCar } from '@/lib/storage/db'
import { useEditor } from '@/stores/editor.store'
import { usePrefs } from '@/stores/prefs.store'
import { BuilderBars } from './BuilderBars'
import { PartTray } from './PartTray'

type Dialog
  = | { kind: 'blocked', problems: string[] }
    | { kind: 'loose', count: number }
    | { kind: 'remove', ids: string[], reason: string }
    | { kind: 'unsaved', to: string }
    | null

/** The structural pieces a child should not delete by accident. */
const PROTECTED = new Set(['chassis_short', 'chassis_long', 'axle_beam', 'wheel_mount'])

/** Marks first-time tips as seen, reading the saved list fresh so two marks in a row never undo each other. */
function markSeen(...ids: string[]) {
  const seen = usePrefs.getState().prefs.tutorialSeen
  const fresh = ids.filter(id => !seen.includes(id))
  if (fresh.length > 0)
    usePrefs.getState().update({ tutorialSeen: [...seen, ...fresh] })
}

export function BuilderScreen() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<BuilderStage | null>(null)
  const navigate = useNavigate()
  const editor = useEditor()
  const prefs = usePrefs(state => state.prefs)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [multi, setMulti] = useState(false)
  const [paired, setPaired] = useState(true)

  const car = editor.history?.present ?? null
  // Made once, knowing the car as it was loaded is already on disk.
  const [autosave] = useState(() => createAutosave({ save: saveCar, onState: state => useEditor.getState().setSaveState(state), savedRevision: car?.revisionId ?? null }))
  const { onPause } = useAppState()
  const compiled = useMemo(() => (car ? compileVehicle(car, getDefinition) : null), [car])
  const loose = useMemo(() => (car ? looseInstanceIds(car, getDefinition) : []), [car])
  // Blocking problems that name a part (a missing piece) are outlined in red just like warnings are.
  const warnings = useMemo(() => (compiled ? (compiled.ok ? compiled.warnings : compiled.problems.filter(problem => problem.instanceId)) : []), [compiled])
  const chosenDefinition = editor.chosen ? getDefinition(editor.chosen) ?? null : null

  const candidates = useMemo(() => {
    if (!car || !chosenDefinition)
      return []
    return findPlacements(chosenDefinition, car.instances, getDefinition, chosenDefinition.wheel ? [0, 1, 2, 3] : [editor.yaw])
  }, [car, chosenDefinition, editor.yaw])

  // The handlers read the latest values through a ref, so the stage is created once and never rebuilt for an edit.
  const latest = useRef({ candidates, chosen: editor.chosen, car, multi, paired })
  latest.current = { candidates, chosen: editor.chosen, car, multi, paired }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas)
      return
    const stage = new BuilderStage(canvas)
    stageRef.current = stage
    stage.onPick = (pick: BuilderPick) => {
      const state = useEditor.getState()
      const { candidates: spots, chosen } = latest.current
      if (pick.kind === 'candidate' && chosen) {
        const spot = spots[pick.index]
        if (spot) {
          state.run({ type: 'place', defId: chosen, pos: spot.pos, yaw: spot.yaw, colour: state.colour, mirror: state.mirror })
          play('snap')
          buzz('light')
        }
      }
      else if (pick.kind === 'instance') {
        const { car: current, multi: several, paired: pair } = latest.current
        const mode = usePrefs.getState().prefs.buildMode
        const part = current?.instances.find(instance => instance.id === pick.id)
        if (mode === 'easy' && pair && part && getDefinition(part.defId)?.wheel) {
          // Easy Build changes an axle's wheels together, so tapping one outlines the whole pair.
          const group = current?.wheelGroups.find(candidate => candidate.instanceIds.includes(pick.id))
          state.select(group ? group.instanceIds : [pick.id])
        }
        else if (mode === 'free' && several) {
          state.select(state.selection.includes(pick.id) ? state.selection.filter(id => id !== pick.id) : [...state.selection, pick.id])
        }
        else {
          state.select([pick.id])
        }
      }
      else {
        state.select([])
      }
    }
    return () => {
      stage.dispose()
      stageRef.current = null
    }
  }, [])

  const first = useRef(true)
  useEffect(() => {
    if (!car || !stageRef.current)
      return
    stageRef.current.setCar(car, first.current)
    if (first.current) {
      stageRef.current.setView('three-quarter', false)
      first.current = false
    }
  }, [car])

  useEffect(() => {
    if (!car)
      return
    const warned = warnings.flatMap(warning => (warning.instanceId ? [warning.instanceId] : []))
    const issue = editor.issue?.instanceId ? [editor.issue.instanceId] : []
    stageRef.current?.setHighlights({ selected: editor.selection, loose, warning: [...warned, ...issue] }, car)
  }, [car, editor.selection, loose, warnings, editor.issue])

  useEffect(() => {
    stageRef.current?.setPlacement(chosenDefinition && candidates.length > 0 ? { definition: chosenDefinition, colour: editor.colour, candidates, focus: Math.min(editor.focus, candidates.length - 1) } : null)
  }, [chosenDefinition, candidates, editor.focus, editor.colour])

  // Autosave: a moment after the last edit, and at once when leaving the screen or the app.
  useEffect(() => {
    if (car)
      autosave.change(car)
  }, [car, autosave])
  useEffect(() => () => {
    // A failure is already on screen; there is nothing more to do once the screen has gone.
    autosave.flush().catch(() => {})
  }, [autosave])
  useEffect(() => onPause(() => {
    autosave.flush().catch(() => {})
  }), [onPause, autosave])

  /** Save, then go. If the save fails (a full device), ask before leaving the change behind. */
  const leaveTo = (to: string) => {
    void autosave.flush().then(() => navigate(to), () => setDialog({ kind: 'unsaved', to }))
  }

  const go = () => {
    usePrefs.getState().update({ lastCarId: car?.carId ?? null, tutorialSeen: [...new Set([...usePrefs.getState().prefs.tutorialSeen, 'drive'])] })
    const last = usePrefs.getState().prefs.lastChallengeId
    // Back to the challenge you were on, or to the list if there was none.
    leaveTo(last ? `/ready/${last}?car=${car?.carId}` : `/play?car=${car?.carId}`)
  }

  const tryDrive = () => {
    if (!compiled)
      return
    if (!compiled.ok) {
      setDialog({ kind: 'blocked', problems: compiled.problems.map(problem => problem.message) })
      return
    }
    if (loose.length > 0) {
      setDialog({ kind: 'loose', count: loose.length })
      return
    }
    go()
  }

  const remove = (ids: string[]) => {
    if (!car)
      return
    const parts = car.instances.filter(instance => ids.includes(instance.id))
    const detached = detachedByRemoving(car, ids, getDefinition)
    if (parts.some(part => PROTECTED.has(part.defId)) || detached.length > 0) {
      setDialog({ kind: 'remove', ids, reason: detached.length > 0 ? `${detached.length} other ${detached.length === 1 ? 'piece' : 'pieces'} will come loose.` : 'This part holds the car together.' })
      return
    }
    editor.run({ type: 'remove', ids })
  }

  useEffect(() => {
    stageRef.current?.setForwardArrow(prefs.buildMode === 'free')
  }, [prefs.buildMode, car])

  // First-time tips, one at a time, only in Easy Build. Each is marked as seen when the player does the thing it asks,
  // and all of them can be skipped here or brought back from Settings.
  const seen = prefs.tutorialSeen
  const edits = editor.history?.past.length ?? 0
  useEffect(() => {
    if (editor.chosen)
      markSeen('pick')
    if (edits > 0)
      markSeen('pick', 'place')
    if (pickerOpen)
      markSeen('pick', 'place', 'colour')
  }, [editor.chosen, edits, pickerOpen])
  const coach = prefs.buildMode !== 'easy'
    ? null
    : !seen.includes('pick')
        ? 'Pick a piece from the tray below'
        : !seen.includes('place')
            ? 'Tap a glowing spot to put it there'
            : !seen.includes('colour')
                ? 'Tap Colour to paint a piece'
                : !seen.includes('drive')
                    ? 'Happy with it? Press Drive!'
                    : null

  const view = (preset: ViewPreset) => stageRef.current?.setView(preset)

  const cycle = (direction: 1 | -1) => {
    const stack = stageRef.current?.stackAt(editor.focus) ?? [editor.focus]
    const at = Math.max(0, stack.indexOf(editor.focus))
    editor.setFocus(stack[(at + direction + stack.length) % stack.length] ?? editor.focus)
  }

  if (!car) {
    return <div className="grid h-full place-items-center"><div className="panel p-6 text-xl font-display">Loading…</div></div>
  }

  return (
    <main className="relative flex h-full w-full flex-col overflow-hidden bg-base-300">
      <div className="relative min-h-0 flex-1">
        {/* Turned and zoomed by touch; every edit made on it can also be made with the buttons around it. */}
        <canvas ref={canvasRef} role="img" aria-label={`${car.name} in 3D`} className="absolute inset-0 h-full w-full" />
        <BuilderBars
          car={car}
          compiled={compiled}
          warnings={warnings}
          loose={loose}
          candidates={candidates.length}
          pickerOpen={pickerOpen}
          setPickerOpen={setPickerOpen}
          onBack={() => leaveTo('/')}
          onDrive={tryDrive}
          onView={view}
          onRemove={remove}
          onCycle={cycle}
          onPlaceFocused={() => {
            const spot = candidates[editor.focus]
            if (spot && editor.chosen)
              editor.run({ type: 'place', defId: editor.chosen, pos: spot.pos, yaw: spot.yaw, colour: editor.colour, mirror: editor.mirror })
          }}
          onRetrySave={() => {
            autosave.flush().catch(() => {})
          }}
          buildMode={prefs.buildMode}
          coach={coach}
          onSkipTips={() => markSeen('pick', 'place', 'colour', 'drive')}
          onMode={mode => usePrefs.getState().update({ buildMode: mode })}
          multi={multi}
          onMulti={setMulti}
          paired={paired}
          onPaired={setPaired}
        />
      </div>
      <PartTray category={editor.category} onCategory={editor.setCategory} chosen={editor.chosen} onChoose={editor.choose} colour={editor.colour} />

      {dialog?.kind === 'blocked' && (
        <Modal title="Can't drive yet" onClose={() => setDialog(null)} actions={<button type="button" className="btn-go" onClick={() => setDialog(null)}>Go back</button>}>
          <ul className="list-disc pl-5">{dialog.problems.map(problem => <li key={problem}>{problem}</li>)}</ul>
        </Modal>
      )}
      {dialog?.kind === 'loose' && (
        <Modal
          title="Loose pieces"
          onClose={() => setDialog(null)}
          actions={(
            <>
              <button type="button" className="btn-nav" onClick={() => setDialog(null)}>Go back and connect them</button>
              <button type="button" className="btn-go" onClick={go}>Keep loose pieces in garage</button>
            </>
          )}
        >
          {dialog.count === 1 ? '1 piece is' : `${dialog.count} pieces are`}
          {' '}
          not joined to the car. It can drive without them, and they stay in your garage.
        </Modal>
      )}
      {dialog?.kind === 'remove' && (
        <Modal
          title="Remove this part?"
          onClose={() => setDialog(null)}
          actions={(
            <>
              <button type="button" className="btn-nav" data-autofocus onClick={() => setDialog(null)}>Keep it</button>
              <button
                type="button"
                className="btn-go"
                onClick={() => {
                  editor.run({ type: 'remove', ids: dialog.ids })
                  setDialog(null)
                }}
              >
                Remove
              </button>
            </>
          )}
        >
          {dialog.reason}
        </Modal>
      )}
      <ConfirmDialog
        open={dialog?.kind === 'unsaved'}
        title="Your last change is not saved"
        body="It could not be saved, so your device may be full. Stay and try again, or leave without it: the car keeps its last saved version."
        confirmLabel="Leave without it"
        onCancel={() => setDialog(null)}
        onConfirm={() => {
          const to = dialog?.kind === 'unsaved' ? dialog.to : '/'
          setDialog(null)
          void navigate(to)
        }}
      />
    </main>
  )
}
