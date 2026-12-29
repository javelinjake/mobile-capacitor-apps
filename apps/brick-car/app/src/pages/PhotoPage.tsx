import type { CarDocument } from '@ld/brick-car-core'
import type { IconName } from '@/components/Icon'
import { carFromPhoto, getDefinition, strengthReport } from '@ld/brick-car-core'
import { pickPhoto, takePhoto } from '@ld/native'
import { useToast } from '@ld/ui'
import { useNavigate, useSearchParams } from 'react-router'
import { Icon } from '@/components/Icon'
import { ScreenHeader } from '@/components/ScreenHeader'
import { useCarThumbnail } from '@/features/garage/use-car-thumbnail'
import { MarkEditor } from '@/features/photo/MarkEditor'
import { PhotoStart } from '@/features/photo/PhotoStart'
import { SquaresEditor } from '@/features/photo/SquaresEditor'
import { usePhotoCar } from '@/features/photo/use-photo-car'
import { newCarStamp } from '@/lib/ids'
import { saveCar } from '@/lib/storage/db'
import { usePrefs } from '@/stores/prefs.store'

const NO_CAR = { revisionId: 'none', instances: [], forward: [0, 1] } as unknown as CarDocument

function Choice<T extends string | number>({ label, value, options, onChange }: { label: string, value: T, options: ReadonlyArray<readonly [T, string, IconName?]>, onChange: (value: T) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-extrabold">{label}</span>
      <div className="flex" role="radiogroup" aria-label={label}>
        {options.map(([id, name, icon], index) => (
          <button key={id} type="button" role="radio" aria-checked={value === id} aria-label={name} onClick={() => onChange(id)} className={`btn-nav !min-h-11 !px-2.5 !text-xs ${index > 0 ? '!rounded-l-none' : ''} ${index < options.length - 1 ? '!rounded-r-none' : ''}`}>
            {icon ? <Icon name={icon} className="size-5" /> : name}
          </button>
        ))}
      </div>
    </div>
  )
}

/**
 * A photo of a real car, side on, becomes a car made of bricks. It all happens on the phone: the player lines up the
 * wheels, watches the car being made, puts right any square that came out wrong, and drives it.
 */
export default function PhotoPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const photo = usePhotoCar(() => toast.push('That photo could not be read. Try another one.', 'error'))
  // In the address, so the phone's own back button closes it too.
  const [search, setSearch] = useSearchParams()
  const fixing = search.has('fix')
  const stopFixing = () => void navigate(-1)
  const picture = useCarThumbnail(photo.car ?? NO_CAR, 520, 260)

  const get = async (from: typeof takePhoto) => {
    try {
      const { blob } = await from({ maxSize: 1600, quality: 85 })
      await photo.open(blob)
    }
    catch (error) {
      // Closing the camera or the gallery without choosing also ends up here, and needs no message.
      if (/denied|permission/i.test(String(error)))
        toast.push('Brick Car is not allowed to use the camera. You can turn it on in your phone\'s settings.', 'error')
    }
  }

  const keep = async (then: 'play' | 'build') => {
    if (!photo.photo)
      return
    const car = carFromPhoto({ ...photo.photo, width: photo.options.width }, { name: 'Photo car', ...newCarStamp() })
    await saveCar(car)
    usePrefs.getState().update({ lastCarId: car.carId })
    void navigate(then === 'play' ? `/play?car=${car.carId}` : `/build/${car.carId}`)
  }

  const stars = photo.car ? strengthReport(photo.car, getDefinition).stars : 0
  const inset = { paddingTop: 'var(--safe-top)', paddingLeft: 'var(--safe-left)', paddingRight: 'var(--safe-right)', paddingBottom: 'var(--safe-bottom)' }

  if (!photo.picture)
    return <main className="studs-bg flex h-full flex-col" style={inset}><PhotoStart busy={photo.busy} onTake={() => void get(takePhoto)} onPick={() => void get(pickPhoto)} /></main>

  if (fixing && photo.photo) {
    return (
      <main className="studs-bg flex h-full flex-col" style={inset}>
        <ScreenHeader title="Fix the colours" back={stopFixing} />
        <SquaresEditor photo={photo.photo} onPaint={photo.paint} onSwap={photo.swap} onDone={stopFixing} />
      </main>
    )
  }

  return (
    <main className="studs-bg flex h-full flex-col" style={inset}>
      <ScreenHeader title="Line it up" back="/starter" end={<button type="button" className="btn-nav !min-h-11 !px-3 !text-xs" onClick={photo.clear}>New photo</button>} />
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-3 px-3 pb-3">
        <div className="panel relative min-h-0 overflow-hidden !p-0">
          {photo.marks && <MarkEditor picture={photo.picture} marks={photo.marks} onMove={photo.moveMarks} onSettle={photo.settleMarks} />}
          <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/65 px-2 py-1 text-center text-xs font-bold text-white">
            {photo.marks ? 'Drag the rings on to the wheels, and the box to the ends of the car.' : 'Looking for the car…'}
          </p>
        </div>
        <div className="flex min-h-0 flex-col gap-1.5">
          <div className="panel relative min-h-0 flex-1 overflow-hidden !p-1" role="status">
            {picture && photo.car && <img src={picture} alt="Your car in bricks" className={`size-full object-contain transition-opacity ${photo.busy ? 'opacity-40' : ''}`} />}
            {photo.busy && <span className="absolute inset-0 grid place-items-center font-display text-lg">Building…</span>}
            {photo.car && !photo.busy && (
              <span className="absolute top-1.5 left-1.5 flex items-center gap-1 rounded bg-black/60 px-1.5 py-0.5 text-xs font-extrabold text-white" aria-label={`Strength ${stars} out of 5`}>
                <Icon name="shield" className="size-4" />
                {`${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}`}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between gap-2">
            <Choice label="Front" value={photo.options.facing} options={[['left', 'Front on the left', 'left'], ['right', 'Front on the right', 'right']] as const} onChange={facing => photo.setOption({ facing })} />
            <Choice label="Size" value={photo.options.length} options={[[8, 'Small'], [12, 'Big']] as const} onChange={length => photo.setOption({ length })} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <Choice label="Width" value={photo.options.width} options={[[2, 'Thin'], [4, 'Normal'], [6, 'Wide']] as const} onChange={width => photo.setOption({ width })} />
            <button type="button" className="btn-nav !min-h-11 !px-2.5 !text-xs" disabled={!photo.photo || photo.busy} onClick={() => setSearch({ fix: '1' })}>Colours</button>
          </div>
          <div className="flex gap-2 pt-0.5">
            <button type="button" className="btn-nav !min-h-12 flex-1" disabled={!photo.car || photo.busy} onClick={() => void keep('build')}>Edit</button>
            <button type="button" className="btn-go !min-h-12 flex-[1.6]" disabled={!photo.car || photo.busy} onClick={() => void keep('play')}>Drive »</button>
          </div>
        </div>
      </div>
    </main>
  )
}
