import type { CarDocument } from '@ld/brick-car-core'
import { compileVehicle, entrySpeedTarget, fitsSpawn, formatSpeed, freeDriveFor, getChallenge, getDefinition } from '@ld/brick-car-core'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Modal } from '@/components/Modal'
import { ScreenHeader } from '@/components/ScreenHeader'
import { useCarThumbnail } from '@/features/garage/use-car-thumbnail'
import { challengePicture } from '@/lib/challenge-pictures'
import { ENVIRONMENTS } from '@/lib/environments'
import { getCar } from '@/lib/storage/db'
import { usePrefs } from '@/stores/prefs.store'

/** The last look before a run: the car, what the challenge is, and the settings that count towards comparing results. */
export default function ReadyPage() {
  const { challengeId = '' } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { prefs, update } = usePrefs()
  const [car, setCar] = useState<CarDocument | 'missing' | null>(null)
  const definition = getChallenge(challengeId)

  useEffect(() => {
    let cancelled = false
    void usePrefs.getState().load()
    void getCar(params.get('car') ?? '').then((found) => {
      if (!cancelled)
        setCar(found ?? 'missing')
    }, () => {
      if (!cancelled)
        setCar('missing')
    })
    return () => {
      cancelled = true
    }
  }, [params])

  const thumbnail = useCarThumbnail(car && car !== 'missing' ? car : ({ revisionId: 'none', instances: [], forward: [0, 1] } as unknown as CarDocument), 420, 260)
  if (!definition)
    return <div className="grid h-full place-items-center"><Link to="/play" className="btn-go">Choose a challenge</Link></div>
  if (car === 'missing') {
    return (
      <div className="grid h-full place-items-center">
        <div className="panel flex max-w-sm flex-col items-center gap-3 p-6 text-center">
          <h1 className="text-xl">That car is not in your garage</h1>
          <p className="font-semibold">Pick another car to drive, or build a new one.</p>
          <Link to="/" className="btn-go">Back to the garage</Link>
        </div>
      </div>
    )
  }
  if (!car)
    return <div className="grid h-full place-items-center"><div className="panel p-6 font-display text-xl">Loading…</div></div>

  const compiled = compileVehicle(car, getDefinition)
  const tooBig = compiled.ok && !fitsSpawn(compiled.vehicle, definition)
  const cue = entrySpeedTarget(definition)
  const motor = definition.power === 'powered'
  // The crash lab does the driving, so there is nothing to set.
  const hands = definition.rule !== 'endurance'
  const picture = challengePicture(definition.id)

  return (
    <main className="studs-bg relative flex h-full flex-col" style={{ paddingTop: 'var(--safe-top)', paddingLeft: 'var(--safe-left)', paddingRight: 'var(--safe-right)', paddingBottom: 'var(--safe-bottom)' }}>
      <ScreenHeader title="Ready to drive?" back={`/play?car=${car.carId}`} />
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-3 px-3 pb-2">
        <div className="panel relative flex min-h-0 flex-col justify-end overflow-hidden !p-0">
          {picture && <img src={picture} alt="" className="absolute inset-0 size-full object-cover" />}
          <span className="absolute top-2 left-2 rounded bg-black/70 px-2 py-0.5 text-xs font-extrabold text-white">{ENVIRONMENTS[definition.environmentId]!.name}</span>
          <div className="relative flex items-center gap-2 bg-panel-deep/90 px-2 py-1">
            <div className="h-14 w-20 shrink-0">{thumbnail ? <img src={thumbnail} alt={car.name} className="size-full object-contain" /> : null}</div>
            <span className="min-w-0 flex-1 truncate font-display">{car.name}</span>
            <Link to={`/build/${car.carId}`} className="btn-nav !min-h-9 !px-3 !text-xs">Change car</Link>
          </div>
        </div>
        <div className="panel flex min-h-0 flex-col gap-1 overflow-y-auto p-3">
          <h2 className="text-lg">{definition.name}</h2>
          <p className="text-sm font-semibold">{definition.objective}</p>
          {cue && <p className="text-sm font-extrabold text-accent">{`Target speed at the line: ${formatSpeed(cue.target)} (give or take ${Math.round(cue.tolerance * 100)}%)`}</p>}
          <div className="flex items-center justify-between border-t border-secondary/30 py-1">
            <span className="font-extrabold">Power</span>
            <span className="rounded-lg border-2 border-secondary/60 px-3 py-1 text-sm font-bold">{motor ? 'Motor on' : 'No motor'}</span>
          </div>
          {hands && (
            <>
              <div className="flex items-center justify-between border-t border-secondary/30 py-1">
                <span className="font-extrabold">Steering help</span>
                <input type="checkbox" className="toggle toggle-success" checked={prefs.steeringHelp} aria-label="Steering help" onChange={event => update({ steeringHelp: event.target.checked })} />
              </div>
              <div className="flex items-center justify-between border-t border-secondary/30 py-1">
                <span className="font-extrabold">Camera</span>
                <select className="select select-bordered select-sm" aria-label="Camera" value={prefs.camera} onChange={event => update({ camera: event.target.value as typeof prefs.camera })}>
                  <option value="chase">Chase</option>
                  <option value="close">Close chase</option>
                  <option value="high">High view</option>
                  <option value="smart">Smart camera</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm font-bold">
                <input type="checkbox" className="checkbox checkbox-sm" checked={prefs.cameraLocked} onChange={event => update({ cameraLocked: event.target.checked })} />
                Lock camera behind car
              </label>
            </>
          )}
          {compiled.ok && compiled.warnings.length > 0 && <p className="text-sm font-bold text-warning">{compiled.warnings[0]!.message}</p>}
          <button type="button" className="btn-go mt-auto" disabled={!compiled.ok} onClick={() => void navigate(`/run/${definition.id}?car=${car.carId}`)}>Start ▶</button>
        </div>
      </div>
      {!compiled.ok && (
        <Modal title="Can't drive yet" actions={<Link to={`/build/${car.carId}`} className="btn-go">Back to the editor</Link>}>
          <ul className="list-disc pl-5">{compiled.problems.map(problem => <li key={problem.code + (problem.instanceId ?? '')}>{problem.message}</li>)}</ul>
        </Modal>
      )}
      {tooBig && (
        <Modal
          title="This car is too big for this start"
          actions={(
            <>
              <Link to={`/build/${car.carId}`} className="btn-nav">Back to the editor</Link>
              <Link to={`/ready/${freeDriveFor(definition.environmentId).id}?car=${car.carId}`} className="btn-go">Open free drive</Link>
            </>
          )}
        >
          It will not fit in the starting space. Your car is not changed. Free drive has plenty of room.
        </Modal>
      )}
    </main>
  )
}
