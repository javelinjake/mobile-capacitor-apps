import type { CarDocument, ChallengeDefinition, ProgressRecord } from '@ld/brick-car-core'
import { CHALLENGES, challengesBy, getChallenge, settingsSignature } from '@ld/brick-car-core'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ScreenHeader } from '@/components/ScreenHeader'
import { useCarThumbnail } from '@/features/garage/use-car-thumbnail'
import { ChallengeCard } from '@/features/play/ChallengeCard'
import { getCar, listCars, listProgress } from '@/lib/storage/db'
import { usePrefs } from '@/stores/prefs.store'

type Tab = 'motor' | 'gravity' | 'free'

const TABS: ReadonlyArray<{ id: Tab, label: string, list: readonly ChallengeDefinition[] }> = [
  { id: 'motor', label: 'Motor', list: challengesBy('powered') },
  { id: 'gravity', label: 'No motor', list: challengesBy('gravity') },
  { id: 'free', label: 'Free drive', list: CHALLENGES.filter(challenge => challenge.rule === 'free') },
]

const tabOf = (challenge: ChallengeDefinition): Tab => challenge.rule === 'free' ? 'free' : challenge.power === 'powered' ? 'motor' : 'gravity'

/**
 * Pick what to do with the car: with its motor, without it, or just drive about. Every one is always open: finishing
 * one never unlocks another. The car being driven is shown, with a way to change it.
 */
export default function PlayPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const prefs = usePrefs(state => state.prefs)
  const [car, setCar] = useState<CarDocument | null>(null)
  const [progress, setProgress] = useState<Map<string, ProgressRecord>>(() => new Map())
  const [tab, setTab] = useState<Tab>('motor')
  const [selected, setSelected] = useState<string | null>(null)

  useEffect(() => {
    void usePrefs.getState().load().then(async () => {
      const id = params.get('car') ?? usePrefs.getState().prefs.lastCarId
      const found = (id ? await getCar(id) : null) ?? (await listCars())[0] ?? null
      setCar(found)
      const last = getChallenge(usePrefs.getState().prefs.lastChallengeId ?? '')
      if (last) {
        setTab(tabOf(last))
        setSelected(last.id)
      }
    })
    void listProgress().then(list => setProgress(new Map(list.map(item => [item.signature, item]))))
  }, [params])

  const thumbnail = useCarThumbnail(car ?? ({ revisionId: 'none', instances: [], forward: [0, 1] } as unknown as CarDocument), 360, 220)
  const { list } = TABS.find(({ id }) => id === tab)!
  const chosen = list.find(challenge => challenge.id === selected) ?? list[0]!
  const progressFor = (challenge: ChallengeDefinition) => progress.get(settingsSignature(challenge, { steeringHelp: prefs.steeringHelp, motor: challenge.power === 'powered', camera: prefs.camera }))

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
        title="What next?"
        back="/"
        end={(
          <div className="flex" role="tablist" aria-label="Kind of challenge">
            {TABS.map(({ id, label }, index) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`btn-nav !min-h-11 !px-3 !text-sm ${index > 0 ? '!rounded-l-none' : ''} ${index < TABS.length - 1 ? '!rounded-r-none' : ''}`}>
                {label}
              </button>
            ))}
          </div>
        )}
      />
      <div className="flex min-h-0 flex-1 gap-2.5 overflow-x-auto px-3 py-1" role="list" aria-label="Challenges" key={tab}>
        {list.map(challenge => (
          <div role="listitem" key={challenge.id} className="max-h-72 self-center" style={{ height: '100%' }}>
            <ChallengeCard challenge={challenge} progress={progressFor(challenge)} selected={challenge.id === chosen.id} onSelect={() => setSelected(challenge.id)} />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 px-3 pt-1 pb-3">
        <div className="panel flex min-w-0 items-center gap-2 !py-0.5 !pr-1 !pl-2">
          <div className="h-11 w-16 shrink-0">{thumbnail ? <img src={thumbnail} alt="" className="size-full object-contain" /> : null}</div>
          <span className="truncate font-display text-sm">{car.name}</span>
          <Link to="/" className="btn-nav !min-h-11 !px-3 !text-xs">Change car</Link>
        </div>
        <button type="button" className="btn-go" onClick={() => go(chosen)}>Next »</button>
      </div>
    </main>
  )
}
