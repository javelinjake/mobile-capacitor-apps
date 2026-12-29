import type { CarDocument } from '@ld/brick-car-core'
import { createStarter, duplicateCar, getDefinition, looseInstanceIds } from '@ld/brick-car-core'
import { ConfirmDialog, useToast } from '@ld/ui'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Modal } from '@/components/Modal'
import { useCarThumbnail } from '@/features/garage/use-car-thumbnail'
import { newCarStamp } from '@/lib/ids'
import { deleteCar, listCars, saveCar } from '@/lib/storage/db'

type Action = { kind: 'menu' | 'rename' | 'delete', car: CarDocument } | null

function CarCard({ car, onMenu }: { car: CarDocument, onMenu: () => void }) {
  const thumbnail = useCarThumbnail(car)
  const loose = looseInstanceIds(car, getDefinition).length
  return (
    <div className="panel flex w-60 shrink-0 flex-col gap-2 p-2">
      <div className="relative grid h-24 place-items-center overflow-hidden rounded-lg bg-base-300/60">
        {thumbnail ? <img src={thumbnail} alt={car.name} className="max-h-full max-w-full object-contain" /> : <span className="opacity-60">…</span>}
        {loose > 0 && (
          <span className="absolute left-1 top-1 rounded bg-warning px-1.5 text-xs font-extrabold text-warning-content">
            {loose}
            {' '}
            loose
          </span>
        )}
      </div>
      <div className="flex items-center gap-2 px-1">
        <div className="min-w-0 flex-1 truncate font-display text-lg">{car.name}</div>
        <button type="button" className="btn-nav !min-h-9 !px-3 !text-sm" onClick={onMenu} aria-label={`More for ${car.name}`}>More</button>
      </div>
      <div className="flex gap-2">
        <Link to={`/play?car=${car.carId}`} className="btn-go !min-h-11 flex-1 !px-3 !text-base">Drive</Link>
        <Link to={`/build/${car.carId}`} className="btn-nav !min-h-11 flex-1 !px-3 !text-sm">Edit</Link>
      </div>
    </div>
  )
}

export default function HomePage() {
  const navigate = useNavigate()
  const [cars, setCars] = useState<CarDocument[] | null>(null)
  const [action, setAction] = useState<Action>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const toast = useToast()
  const copy = (car: CarDocument) => {
    const { now, random } = newCarStamp()
    return saveCar(duplicateCar(car, now, random))
  }

  const refresh = useCallback(() => {
    void listCars().then(setCars, () => setCars([]))
  }, [])
  useEffect(refresh, [refresh])

  const tryACar = async () => {
    const { now, random } = newCarStamp()
    const car = createStarter('racer', now, random)
    await saveCar(car)
    void navigate(`/run/kitchen_sprint?car=${car.carId}`)
  }

  const startRename = (car: CarDocument) => {
    setName(car.name)
    setAction({ kind: 'rename', car })
  }

  const guarded = async (work: () => Promise<void>) => {
    try {
      await work()
      setAction(null)
      setError(null)
      refresh()
    }
    catch {
      setError('That could not be saved. Your device may be full.')
    }
  }

  return (
    <main className="studs-bg relative flex h-full flex-col" style={{ paddingTop: 'var(--safe-top)', paddingLeft: 'var(--safe-left)', paddingRight: 'var(--safe-right)', paddingBottom: 'var(--safe-bottom)' }}>
      <header className="flex items-center justify-between p-3">
        <h1 className="text-3xl">My Garage</h1>
        <Link to="/settings" className="btn-nav" aria-label="Settings">Settings</Link>
      </header>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-y-auto px-4">
        {cars && cars.length > 0 && (
          <div className="flex w-full shrink-0 gap-3 overflow-x-auto pb-2" role="list" aria-label="Your cars">
            {cars.map(car => (
              <div role="listitem" key={car.carId}>
                <CarCard car={car} onMenu={() => setAction({ kind: 'menu', car })} />
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/starter" className="btn-go !min-h-14 !px-8 !text-2xl">Build a car</Link>
          <button type="button" className="btn-nav !min-h-14 !px-8 !text-xl" onClick={() => void tryACar()}>Try a car</button>
        </div>
      </div>

      {action?.kind === 'menu' && (
        <Modal
          title={action.car.name}
          onClose={() => setAction(null)}
          actions={(
            <>
              <button type="button" className="btn-nav" onClick={() => startRename(action.car)}>Rename</button>
              <button type="button" className="btn-nav" onClick={() => void guarded(() => copy(action.car))}>Duplicate</button>
              <button type="button" className="btn-nav !border-error !text-error" onClick={() => setAction({ kind: 'delete', car: action.car })}>Delete</button>
              <button type="button" className="btn-go" onClick={() => setAction(null)}>Done</button>
            </>
          )}
        >
          {error}
        </Modal>
      )}
      {action?.kind === 'rename' && (
        <Modal
          title="Rename car"
          onClose={() => setAction(null)}
          actions={(
            <>
              <button type="button" className="btn-nav" onClick={() => setAction(null)}>Cancel</button>
              <button type="button" className="btn-go" disabled={name.trim().length === 0} onClick={() => void guarded(() => saveCar({ ...action.car, name: name.trim().slice(0, 40), updatedAt: newCarStamp().now }))}>Save</button>
            </>
          )}
        >
          <input className="input input-bordered w-full text-lg font-bold" value={name} maxLength={40} aria-label="Car name" data-autofocus onChange={event => setName(event.target.value)} />
          {error && <div className="mt-2 text-error">{error}</div>}
        </Modal>
      )}
      <ConfirmDialog
        open={action?.kind === 'delete'}
        title={`Delete ${action?.car.name ?? 'this car'}?`}
        body="This cannot be undone. Results from earlier drives keep their own copy of the car."
        confirmLabel="Delete"
        onCancel={() => setAction(null)}
        onConfirm={() => {
          const doomed = action?.car
          if (doomed)
            void deleteCar(doomed.carId).then(refresh, () => toast.push('That car could not be deleted. Try again.', 'error'))
          setAction(null)
        }}
      />
    </main>
  )
}
