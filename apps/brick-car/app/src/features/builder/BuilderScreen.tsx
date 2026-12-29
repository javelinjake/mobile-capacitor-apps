import type { Tip } from './BuilderBars'
import type { ScreenDirection } from '@/lib/engine/aim'
import { compileVehicle, detachedByRemoving, getDefinition, looseInstanceIds, strengthReport } from '@ld/brick-car-core'
import { useAppState } from '@ld/native/react'
import { ConfirmDialog } from '@ld/ui'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Modal } from '@/components/Modal'
import { createAutosave } from '@/lib/autosave'
import { BuilderStage } from '@/lib/engine/builder-stage'
import { buzz } from '@/lib/feedback'
import { saveCar } from '@/lib/storage/db'
import { useEditor } from '@/stores/editor.store'
import { usePrefs } from '@/stores/prefs.store'
import { BuilderBars, PAD_PX, TOP_BAR_PX } from './BuilderBars'
import { PartTray } from './PartTray'
import { usePlacement } from './use-placement'

type Dialog
  = | { kind: 'blocked', problems: string[] }
    | { kind: 'loose', count: number }
    | { kind: 'remove', ids: string[], reason: string }
    | { kind: 'unsaved', to: string }
    | null

/** The structural pieces a child should not delete by accident. */
const PROTECTED = new Set(['chassis', 'axle_beam', 'mount'])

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
  const [weakShown, setWeakShown] = useState(false)
  const settled = useDeferredValue(car)
  const strength = useMemo(() => (settled && settled.instances.length > 1 ? strengthReport(settled, getDefinition) : null), [settled])
  const placement = usePlacement(car)
  const { definition: held, candidates, focus } = placement

  // The handlers read the latest values through a ref, so the stage is created once and never rebuilt for an edit.
  const latest = useRef({ car, multi, paired, placement })
  latest.current = { car, multi, paired, placement }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas)
      return
    const stage = new BuilderStage(canvas)
    stageRef.current = stage
    if (import.meta.env.DEV)
      (window as unknown as { __builder?: BuilderStage }).__builder = stage
    stage.onAim = (index) => {
      latest.current.placement.aimAtSpot(index)
      buzz('light')
    }
    stage.onConfirm = () => latest.current.placement.place()
    stage.onSelect = (id) => {
      const state = useEditor.getState()
      const { car: current, multi: several, paired: pair } = latest.current
      const mode = usePrefs.getState().prefs.buildMode
      const part = current?.instances.find(instance => instance.id === id)
      setWeakShown(false)
      setPickerOpen(false)
      if (!id || !part) {
        state.select([])
      }
      else if (mode === 'easy' && pair && getDefinition(part.defId)?.wheel) {
        // Easy Build changes an axle's wheels together, so tapping one outlines the whole pair.
        const group = current?.wheelGroups.find(candidate => candidate.instanceIds.includes(id))
        state.select(group ? group.instanceIds : [id])
      }
      else if (mode === 'free' && several) {
        state.select(state.selection.includes(id) ? state.selection.filter(other => other !== id) : [...state.selection, id])
      }
      else {
        state.select([id])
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
    const weak = weakShown ? strength?.weakest ?? [] : []
    stageRef.current?.setHighlights({ selected: editor.selection, loose, warning: [...warned, ...issue, ...weak] }, car)
  }, [car, editor.selection, loose, warnings, editor.issue, weakShown, strength])

  useEffect(() => {
    stageRef.current?.setPlacement(held && candidates.length > 0 ? { definition: held, colour: editor.colour, candidates, focus, pair: placement.pair } : null)
  }, [held, candidates, focus, editor.colour, placement.pair])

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
    if (parts.some(part => PROTECTED.has(getDefinition(part.defId)?.shape ?? '')) || detached.length > 0) {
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
        ? 'Pick a piece on the left, or pull it onto the car'
        : !seen.includes('colour') && seen.includes('place')
            ? 'Tap a piece on the car to paint or move it'
            : !seen.includes('drive') && seen.includes('place')
                ? 'Happy with it? Press Drive!'
                : null

  const retrySave = () => {
    autosave.flush().catch(() => {})
  }
  const tip: Tip | null = editor.issue
    ? { text: editor.issue.message, tone: 'error' }
    : editor.saveState === 'error'
      ? { text: 'Couldn’t save. Your device may be full.', tone: 'error', action: { label: 'Retry save', run: retrySave } }
      : held
        ? { text: placement.hint }
        : weakShown && strength
          ? { text: strength.weakest.length > 0 ? 'The pieces outlined in red come off first in a crash. Tie them down with a plate across the join.' : 'Nothing here is likely to come off. Try a crash test!' }
          : warnings[0]
            ? { text: warnings[0].message }
            : loose.length > 0
              ? { text: 'Loose pieces are outlined in amber' }
              : coach ? { text: coach, action: { label: 'Skip tips', run: () => markSeen('pick', 'place', 'colour', 'drive') } } : null

  // The car stays in the middle of the space the controls leave.
  const padShown = held !== null || editor.selection.length > 0
  const tipShown = tip !== null
  const framed = useRef(false)
  useEffect(() => {
    stageRef.current?.setInsets({ top: TOP_BAR_PX, right: padShown ? PAD_PX : 0, bottom: padShown || !tipShown ? TOP_BAR_PX : TOP_BAR_PX * 2, left: 0 }, framed.current)
    framed.current = true
  }, [padShown, tipShown])

  /** A piece pulled out of the tray: choose it, then show it wherever the finger is over the car. */
  const carry = (id: string, x: number, y: number) => {
    if (useEditor.getState().chosen !== id)
      editor.choose(id)
    const index = stageRef.current?.aimAt(x, y) ?? -1
    if (index >= 0)
      placement.aimAtSpot(index)
  }
  const drop = (at: { x: number, y: number } | null) => {
    const canvas = canvasRef.current?.getBoundingClientRect()
    if (at && canvas && at.x > canvas.left && (stageRef.current?.aimAt(at.x, at.y) ?? -1) >= 0)
      placement.place()
  }

  const nudge = (direction: ScreenDirection) => {
    // After a piece goes down there is none showing: the first press brings the next one in beside it.
    if (focus < 0)
      placement.resume()
    else
      placement.aimAtSpot(stageRef.current?.nudge(direction) ?? focus)
  }

  if (!car) {
    return <div className="grid h-full place-items-center"><div className="panel p-6 text-xl font-display">Loading…</div></div>
  }

  return (
    <main className="flex h-full w-full overflow-hidden bg-base-300">
      <PartTray category={editor.category} onCategory={editor.setCategory} chosen={editor.chosen} onChoose={editor.choose} colour={editor.colour} recent={prefs.recentParts} onCarry={carry} onDrop={drop} />
      <div className="bench-bg relative min-w-0 flex-1">
        {/* Turned and zoomed by touch; every edit made on it can also be made with the buttons around it. */}
        <canvas ref={canvasRef} role="img" aria-label={`${car.name} in 3D`} className="absolute inset-0 h-full w-full" />
        <BuilderBars
          car={car}
          compiled={compiled}
          strength={strength}
          weakShown={weakShown}
          onWeak={() => setWeakShown(!weakShown)}
          tip={tip}
          placing={held ? { ready: focus >= 0, side: placement.side, bothSides: placement.bothSides } : null}
          pickerOpen={pickerOpen}
          setPickerOpen={setPickerOpen}
          onBack={() => leaveTo('/')}
          onDrive={tryDrive}
          onView={preset => stageRef.current?.setView(preset)}
          onRemove={remove}
          onNudge={nudge}
          onPlace={placement.place}
          buildMode={prefs.buildMode}
          onMode={mode => usePrefs.getState().update({ buildMode: mode })}
          multi={multi}
          onMulti={setMulti}
          paired={paired}
          onPaired={setPaired}
        />
      </div>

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
