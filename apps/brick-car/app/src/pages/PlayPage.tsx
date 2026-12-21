import type { CarDocument, ChallengeDefinition, ProgressRecord } from '@ld/brick-car-core'
import { challengesIn, freeDriveFor, settingsSignature } from '@ld/brick-car-core'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ScreenHeader } from '@/components/ScreenHeader'
import { useCarThumbnail } from '@/features/garage/use-car-thumbnail'
import { getCar, listCars, listProgress } from '@/lib/storage/db'
import { usePrefs } from '@/stores/prefs.store'

type Place = 'kitchen' | 'garden'

function Card({ challenge, progress, selected, onSelect }: { challenge: ChallengeDefinition, progress?: ProgressRecord, selected: boolean, onSelect: () => void }) {
  const best = progress?.bestValue
  const unit = challenge.primary.unit
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`panel flex w-44 shrink-0 flex-col gap-1 p-2 text-left ${selected ? '!border-accent !shadow-[0_0_0_3px_rgba(255,210,31,0.4)]' : ''}`}
    >
      <span className="font-display text-base leading-tight">{challenge.name.replace(/^(Kitchen|Garden) /, '')}</span>
      <span className="min-h-[2.4rem] text-xs font-semibold leading-tight opacity-90">{challenge.objective}</span>
      <span className="flex items-center justify-between text-xs font-extrabold">
        <span>{best === null || best === undefined ? 'Not tried' : `Best ${unit === 's' ? best.toFixed(1) : best.toFixed(unit === 'pts' ? 0 : 1)} ${unit}`}</span>
        <span aria-label={progress?.great ? 'Great run earned' : progress?.finished ? 'Finished' : 'Not finished'}>{progress?.great ? '★' : progress?.finished ? '✓' : ''}</span>
      </span>
    </button>
  )
}

/**
 * Pick a place and a challenge. Every one is always open: finishing one never unlocks another. The car being driven
 * is shown, with a way to change it.
 */
export default function PlayPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const prefs = usePrefs(state => state.prefs)
  const [car, setCar] = useState<CarDocument | null>(null)
  const [progress, setProgress] = useState<Map<string, ProgressRecord>>(() => new Map())
  const [place, setPlace] = useState<Place>('kitchen')
  const [selected, setSelected] = useState<string | null>(null)

  useEffect(() => {
    void usePrefs.getState().load().then(async () => {
      const id = params.get('car') ?? usePrefs.getState().prefs.lastCarId
      const found = (id ? await getCar(id) : null) ?? (await listCars())[0] ?? null
      setCar(found)
      const last = usePrefs.getState().prefs.lastChallengeId
      if (last?.startsWith('garden'))
        setPlace('garden')
      setSelected(last && !last.startsWith('free') ? last : null)
    })
    void listProgress().then(list => setProgress(new Map(list.map(item => [item.signature, item]))))
  }, [params])

  const thumbnail = useCarThumbnail(car ?? ({ revisionId: 'none', instances: [], forward: [0, 1] } as unknown as CarDocument), 360, 220)
  const list = challengesIn(place)
  const chosen = list.find(challenge => challenge.id === selected) ?? list[0]!
  const settings = { steeringHelp: prefs.steeringHelp, motor: true, camera: prefs.camera }
  const progressFor = (challenge: ChallengeDefinition) => progress.get(settingsSignature(challenge, { ...settings, motor: challenge.power === 'powered' }))

  const changePlace = (name: Place) => {
    setPlace(name)
    setSelected(null)
  }

  const go = (challenge: ChallengeDefinition) => {
    usePrefs.getState().update({ lastChallengeId: challenge.id, lastCarId: car?.carId ?? null })
    void navigate(`/ready/${challenge.id}?car=${car?.carId}`)
  }

  if (!car) {
    return (
      <div className="grid h-full place-items-center">
        <div className="panel flex flex-col items-center gap-3 p-6">
          <div className="font-display text-xl">Build a car first</div>
          <Link to="/starter" className="btn-go">Build a car</Link>
        </div>
      </div>
    )
  }

  return (
    <main className="studs-bg flex h-full flex-col" style={{ paddingTop: 'var(--safe-top)', paddingLeft: 'var(--safe-left)', paddingRight: 'var(--safe-right)', paddingBottom: 'var(--safe-bottom)' }}>
      <ScreenHeader
        title="Choose a challenge"
        back="/"
        end={(
          <div className="flex" role="tablist" aria-label="Place">
            {(['kitchen', 'garden'] as const).map(name => (
              <button key={name} type="button" role="tab" aria-selected={place === name} onClick={() => changePlace(name)} className={`btn-nav !min-h-10 !px-3 !text-sm ${name === 'kitchen' ? '!rounded-r-none' : '!rounded-l-none'} ${place === name ? '!bg-secondary !text-secondary-content' : ''}`}>
                {name === 'kitchen' ? 'Kitchen' : 'Garden'}
              </button>
            ))}
          </div>
        )}
      />
      <div className="flex min-h-0 flex-1 items-center gap-3 px-3">
        <div className="panel hidden w-44 shrink-0 flex-col items-center gap-1 p-2 sm:flex">
          <div className="h-24 w-full">{thumbnail ? <img src={thumbnail} alt={car.name} className="h-full w-full object-contain" /> : null}</div>
          <span className="max-w-full truncate font-display text-sm">{car.name}</span>
          <Link to={`/build/${car.carId}`} className="btn-nav !min-h-9 !px-3 !text-xs">Change car</Link>
        </div>
        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto py-2" role="list" aria-label="Challenges">
          {list.map(challenge => (
            <div role="listitem" key={challenge.id}>
              <Card challenge={challenge} progress={progressFor(challenge)} selected={challenge.id === chosen.id} onSelect={() => setSelected(challenge.id)} />
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between p-3">
        <button type="button" className="btn-nav" onClick={() => go(freeDriveFor(place))}>Free drive</button>
        <button type="button" className="btn-go" onClick={() => go(chosen)}>Next »</button>
      </div>
    </main>
  )
}
