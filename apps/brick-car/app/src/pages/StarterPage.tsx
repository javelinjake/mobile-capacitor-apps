import type { StarterId } from '@ld/brick-car-core'
import { createEmptyCar, createStarter, STARTERS } from '@ld/brick-car-core'
import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { ScreenHeader } from '@/components/ScreenHeader'
import { useCarThumbnail } from '@/features/garage/use-car-thumbnail'
import { idRandom } from '@/lib/ids'
import { saveCar } from '@/lib/storage/db'

function StarterCard({ id, name, tagline, onChoose }: { id: StarterId, name: string, tagline: string, onChoose: () => void }) {
  const car = useMemo(() => createStarter(id, 0, () => 0.5), [id])
  const thumbnail = useCarThumbnail(car, 360, 220)
  return (
    <button type="button" className="panel flex w-64 flex-col items-center gap-1 p-2 active:scale-[0.98]" onClick={onChoose} aria-label={`${name}: ${tagline}`}>
      <div className="font-display text-xl">{name}</div>
      <div className="grid h-36 w-full place-items-center overflow-hidden">{thumbnail ? <img src={thumbnail} alt="" className="max-h-full max-w-full object-contain" /> : null}</div>
      <div className="w-full rounded-lg bg-base-content/90 py-1 text-center text-base font-bold text-base-300">{tagline}</div>
    </button>
  )
}

export default function StarterPage() {
  const navigate = useNavigate()

  const start = async (id: StarterId | 'empty') => {
    const car = id === 'empty' ? createEmptyCar({ name: 'My car', now: Date.now(), random: idRandom }) : createStarter(id, Date.now(), idRandom)
    await saveCar(car)
    void navigate(`/build/${car.carId}`)
  }

  return (
    <main className="studs-bg flex h-full flex-col" style={{ paddingTop: 'var(--safe-top)', paddingLeft: 'var(--safe-left)', paddingRight: 'var(--safe-right)', paddingBottom: 'var(--safe-bottom)' }}>
      <ScreenHeader title="Choose your starter" back="/" />
      <div className="flex min-h-0 flex-1 items-center justify-center gap-4 px-4">
        {STARTERS.map(starter => <StarterCard key={starter.id} {...starter} onChoose={() => void start(starter.id)} />)}
        <button type="button" className="panel flex w-64 flex-col items-center gap-1 p-2 active:scale-[0.98]" onClick={() => void start('empty')}>
          <div className="font-display text-xl">Start empty</div>
          <div className="grid h-36 place-items-center text-6xl">＋</div>
          <div className="w-full rounded-lg bg-base-content/90 py-1 text-center text-base font-bold text-base-300">Build your own</div>
        </button>
      </div>
    </main>
  )
}
