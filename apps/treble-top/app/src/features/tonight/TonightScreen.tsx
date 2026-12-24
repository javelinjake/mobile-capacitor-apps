import type { Game, Save } from '@ld/treble-top-core'
import { useGoBack } from '@ld/app-kit/router'
import { canPlayNight, isOver, landlordById, landlordsOn } from '@ld/treble-top-core'
import { Face } from '@/components/art/Face'
import { Screen, TitleBar } from '@/components/Screen'
import { dateName } from '@/lib/clock'
import { useSave } from '@/lib/save/game'
import { useScoreNews } from '@/lib/tables/scores'
import { ShareScore } from './ShareScore'
import { Tables } from './Tables'

interface TonightScreenProps {
  date: string
  /** Start it, or carry on with it. */
  onPlay: () => void
  onBuy: () => void
}

/** What the one go is worth to this player: theirs, free for once, or for sale. */
function sayTerms(save: Save, date: string): string {
  if (save.nights[date])
    return 'One go.'
  if (!canPlayNight(save, date))
    return 'You’ve had your free one. Tonight’s run comes with the game.'
  return save.unlocked ? 'One go.' : 'One go, and your first night’s free.'
}

/** The same run for everybody, once a night, and how your table got on. */
export function TonightScreen({ date, onPlay, onBuy }: TonightScreenProps) {
  const save = useSave()
  const goBack = useGoBack()
  const news = useScoreNews(date)
  const landlords = landlordsOn(date)
  const night: Game | null = save.nights[date]?.game ?? null
  const isDone = night !== null && isOver(night)

  return (
    <Screen onBack={goBack} insetBottom={false}>
      <TitleBar title="Tonight’s run" onBack={goBack} />
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <p className="px-5 pt-1 text-[1.0625rem]">{`${dateName(date)}. Everyone gets the same three landlords and the same mats to pick from. ${sayTerms(save, date)}`}</p>
        <ul aria-label="Tonight’s landlords" className="grid grid-cols-3 gap-2 px-5 pb-6 pt-4 short:pb-4 short:pt-3">
          {landlords.map(id => (
            <li key={id} className="text-center">
              <Face landlord={id} className="mx-auto h-[6.25rem] w-[6.25rem] short:h-20 short:w-20" />
              <p className="mt-1.5 text-base font-bold">{landlordById(id).name}</p>
            </li>
          ))}
        </ul>
        <div data-theme="card" className="flex flex-1 flex-col gap-6 rounded-t-[1.75rem] bg-base-100 px-5 pb-4 pt-6 text-base-content">
          {news ? <p role="status" className="rounded-2xl bg-white px-4 py-3 font-semibold">{news}</p> : null}
          <Tables date={date} landlords={landlords} tonight={night} />
        </div>
      </main>
      <div data-theme="card" className="shrink-0 bg-base-100 px-5 pt-2" style={{ paddingBottom: 'calc(var(--safe-bottom) + 1.25rem)' }}>
        {isDone
          ? <ShareScore date={date} game={night} />
          : canPlayNight(save, date)
            ? <button type="button" className="btn btn-primary btn-main w-full" onClick={onPlay}>{night ? 'Carry on tonight’s run' : 'Play tonight’s run'}</button>
            : <button type="button" className="btn btn-primary btn-main w-full" onClick={onBuy}>See what you get</button>}
      </div>
    </Screen>
  )
}
