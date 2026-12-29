import type { StarterId } from '@ld/brick-car-core'
import type { ReactNode } from 'react'
import { createEmptyCar, createStarter, STARTERS } from '@ld/brick-car-core'
import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { Icon } from '@/components/Icon'
import { ScreenHeader } from '@/components/ScreenHeader'
import { useCarThumbnail } from '@/features/garage/use-car-thumbnail'
import { newCarStamp } from '@/lib/ids'
import { saveCar } from '@/lib/storage/db'

function Card({ name, tagline, onChoose, children }: { name: string, tagline: string, onChoose: () => void, children: ReactNode }) {
  return (
    <button type="button" className="panel flex min-h-0 min-w-0 flex-col items-center overflow-hidden px-2 py-1 active:scale-[0.98]" onClick={onChoose} aria-label={`${name}: ${tagline}`}>
      <span className="grid min-h-0 w-full flex-1 place-items-center overflow-hidden">{children}</span>
      <span className="truncate font-display text-lg leading-tight">{name}</span>
      <span className="truncate text-xs font-bold opacity-80">{tagline}</span>
    </button>
  )
}

function StarterCard({ id, name, tagline, onChoose }: { id: StarterId, name: string, tagline: string, onChoose: () => void }) {
  const car = useMemo(() => createStarter(id, 0, () => 0.5), [id])
  const thumbnail = useCarThumbnail(car, 360, 220)
  return <Card name={name} tagline={tagline} onChoose={onChoose}>{thumbnail ? <img src={thumbnail} alt="" className="h-full max-h-full w-full object-contain" /> : null}</Card>
}

export default function StarterPage() {
  const navigate = useNavigate()

  const start = async (id: StarterId | 'empty') => {
    const { now, random } = newCarStamp()
    const car = id === 'empty' ? createEmptyCar({ name: 'My car', now, random }) : createStarter(id, now, random)
    await saveCar(car)
    void navigate(`/build/${car.carId}`)
  }

  return (
    <main className="studs-bg flex h-full flex-col" style={{ paddingTop: 'var(--safe-top)', paddingLeft: 'var(--safe-left)', paddingRight: 'var(--safe-right)', paddingBottom: 'var(--safe-bottom)' }}>
      <ScreenHeader title="Choose your starter" back="/" />
      <div className="mx-auto grid min-h-0 w-full max-w-5xl flex-1 auto-rows-fr grid-cols-4 gap-2 px-3 pb-3 lg:max-h-[36rem]">
        {STARTERS.map(starter => <StarterCard key={starter.id} {...starter} onChoose={() => void start(starter.id)} />)}
        <Card name="Start empty" tagline="Build your own" onChoose={() => void start('empty')}><Icon name="plus" className="h-14 w-14 text-secondary" /></Card>
        <Card name="From a photo" tagline="Your real brick car" onChoose={() => void navigate('/photo')}><Icon name="camera" className="h-14 w-14 text-secondary" /></Card>
      </div>
    </main>
  )
}
