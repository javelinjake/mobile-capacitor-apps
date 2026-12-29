import { canReset, entrySpeedTarget, getChallenge } from '@ld/brick-car-core'
import { useRef } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { Modal } from '@/components/Modal'
import { FilmOverlay } from '@/features/drive/FilmOverlay'
import { RunHud } from '@/features/drive/RunHud'
import { TouchControls } from '@/features/drive/TouchControls'
import { useRun } from '@/features/drive/use-run'
import { ENVIRONMENTS } from '@/lib/environments'
import { usePrefs } from '@/stores/prefs.store'

/** The driving screen: the view, the controls over it, and the menus. What happens in a run is in `useRun`. */
export default function RunPage() {
  const { challengeId = '' } = useParams()
  const [params] = useSearchParams()
  const carId = params.get('car') ?? ''
  const prefs = usePrefs(state => state.prefs)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { phase, count, hud, problems, notice, shot, frameRate, canWatch, stage, run, ...act } = useRun(challengeId, carId, canvasRef)
  const definition = getChallenge(challengeId)

  if (!definition)
    return <div className="grid h-full place-items-center"><Link to="/" className="btn-go">Back to the garage</Link></div>

  const cycleCamera = () => {
    const order = ['chase', 'close', 'high', 'smart'] as const
    const next = order[(order.indexOf(prefs.camera) + 1) % order.length]!
    usePrefs.getState().update({ camera: next })
    stage.current?.setCameraMode(next)
  }
  const toggleLock = () => {
    usePrefs.getState().update({ cameraLocked: !prefs.cameraLocked })
    stage.current?.setCameraLocked(!prefs.cameraLocked)
  }
  const free = definition.rule === 'free'
  const target = entrySpeedTarget(definition)
  const cue = target && run.current.scratch.entered !== 1 && run.current.scratch.cut !== 1 ? { target: target.target, near: Math.abs(hud.speed - target.target) <= target.target * target.tolerance } : null
  const film = phase === 'film'
  // The crash lab does the driving: there is nothing to steer.
  const hands = definition.rule !== 'endurance'

  return (
    // The whole driving screen is `touch-none`: thumbs held on the controls must never pinch-zoom or pan the page.
    <main className="relative h-full w-full touch-none overflow-hidden bg-base-300">
      <canvas ref={canvasRef} role="img" aria-label={`Your car on ${definition.name}`} className="absolute inset-0 h-full w-full touch-none" />

      {phase === 'loading' && problems.length === 0 && (
        <div className="absolute inset-0 grid place-items-center bg-base-300" role="status">
          <div className="panel flex items-center gap-3 px-6 py-4 font-display text-xl">
            <span className="loading loading-spinner" />
            {`Getting the ${ENVIRONMENTS[definition.environmentId]!.name.toLowerCase()} ready…`}
          </div>
        </div>
      )}

      {!film && phase !== 'loading' && (
        <>
          <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3" style={{ paddingTop: 'max(0.75rem, var(--safe-top))', paddingLeft: 'max(0.75rem, var(--safe-left))', paddingRight: 'max(0.75rem, var(--safe-right))' }}>
            <button type="button" className="btn-nav" onClick={act.pause} aria-label="Pause">Pause</button>
            <RunHud name={definition.name} hud={hud} timed={!free} cue={cue} />
            <div className="flex flex-col items-end gap-1">
              {canReset(definition) && <button type="button" className="btn-nav" onClick={act.reset}>Reset</button>}
              {hands && (
                <>
                  <button type="button" className="btn-nav !min-h-9 !px-3 !text-xs" onClick={cycleCamera} aria-label={`Camera: ${prefs.camera}`}>{`Cam: ${prefs.camera}`}</button>
                  <button type="button" className="btn-nav !min-h-9 !px-3 !text-xs" aria-pressed={prefs.cameraLocked} onClick={toggleLock}>{prefs.cameraLocked ? 'Camera locked' : 'Lock camera'}</button>
                </>
              )}
            </div>
          </div>
          {hands && stage.current && <TouchControls input={stage.current.input} motor={definition.power === 'powered'} leftHanded={prefs.leftHanded} />}
        </>
      )}

      {phase === 'running' && notice && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center gap-2" style={{ marginBottom: 'var(--safe-bottom)' }}>
          <div className="panel px-4 py-1.5 font-display text-lg" role="status">{notice}</div>
          {canWatch && <button type="button" className="btn-go pointer-events-auto !min-h-11 !px-5 !text-base" onClick={act.watchCrash}>Watch that crash</button>}
        </div>
      )}

      {phase === 'countdown' && hands && !prefs.tutorialSeen.includes('drive-hint') && (
        <div className="panel pointer-events-none absolute inset-x-0 bottom-28 mx-auto w-fit max-w-md px-4 py-2 text-center text-base font-bold" role="status">
          {definition.power === 'powered' ? 'Hold the arrows to steer. Hold Go to drive and Brake to stop.' : 'No motor: hold the arrows to steer, and let the hill do the rest.'}
        </div>
      )}

      {phase === 'countdown' && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-live="assertive">
          <div className="font-display text-9xl text-white drop-shadow-[0_6px_0_rgba(0,0,0,0.4)]">{count > 0 ? count : 'Go!'}</div>
        </div>
      )}

      {film && <FilmOverlay shot={shot.index} count={shot.count} onSkip={act.skipFilm} />}

      {prefs.showFrameRate && frameRate && !film && (
        <div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 bg-black/70 px-2 text-xs font-bold text-white tabular-nums" style={{ marginBottom: 'var(--safe-bottom)' }}>{frameRate}</div>
      )}

      {phase === 'paused' && (
        <Modal
          title="Paused"
          onClose={act.resume}
          actions={(
            <>
              <button type="button" className="btn-go" data-autofocus onClick={act.resume}>Resume</button>
              <button type="button" className="btn-nav" onClick={act.restart}>Restart</button>
              <button type="button" className="btn-nav" onClick={() => void act.leave(`/build/${carId}`)}>Change car</button>
              <button type="button" className="btn-nav" onClick={() => void act.leave('/')}>Garage</button>
            </>
          )}
        />
      )}

      {problems.length > 0 && (
        <Modal title="Can't drive" actions={<Link to={carId ? `/build/${carId}` : '/'} className="btn-go">Back</Link>}>
          <ul className="list-disc pl-5">{problems.map(problem => <li key={problem}>{problem}</li>)}</ul>
        </Modal>
      )}
    </main>
  )
}
