import type { Row } from '@ld/two-point-two-core'
import { useMediaQuery } from '@ld/react-utils'
import { dailyState, tableFor } from '@ld/two-point-two-core'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { PitScene } from '@/components/car/Car'
import { OnIcon, SettingsIcon } from '@/components/icons'
import { Actions, RoundButton, Screen } from '@/components/Screen'
import { TABLE, TableLine, TableRow } from '@/components/TableRow'
import { stopName } from '@/lib/clock'
import { dailyPlayPlace, howPlace, PRACTICE, SETTINGS, tablePlace, TIMES } from '@/lib/places'
import { game, useSave } from '@/lib/save/game'
import { askAboutAds } from '@/lib/services/ads'
import { useToday } from '@/lib/use-today'
import { CarSheet } from './CarSheet'

/** As many lines of the table as leave room for the car and the buttons. The rest are a press away. */
function useLines(): number {
  const isShort = useMediaQuery('(max-height: 45rem)')
  const isTiny = useMediaQuery('(max-height: 38rem)')
  return isTiny ? 2 : isShort ? 3 : 4
}

/** The quickest few, and always your own line, wherever it is. */
function linesToShow(table: Row[], room: number): { row: Row, place: number }[] {
  const placed = table.map((row, index) => ({ row, place: index + 1 }))
  const top = placed.slice(0, room)
  const you = placed.find(({ row }) => row.isYou)
  return !you || top.includes(you) ? top : [...top.slice(0, room - 1), you]
}

/** Today's stop and everybody's times at it, with the car waiting. */
export function HomeScreen() {
  const save = useSave()
  const today = useToday()
  const navigate = useNavigate()
  const [isChoosing, setChoosing] = useState(false)
  const isReady = dailyState(save, today, today) === 'ready'
  const table = tableFor(save, today)
  const room = useLines()
  const lines = linesToShow(table, isReady ? room - 1 : room)
  const hidden = table.length - lines.length

  useEffect(() => void askAboutAds(), [])

  // Nobody should spend the one go of the day finding out which finger does what.
  const goTo = (place: string) => void navigate(save.hasLearned ? place : howPlace(place))

  return (
    <Screen>
      <div className="relative min-h-[8rem] flex-1 overflow-hidden">
        <PitScene car={save.car} label="The car, stopped in its pit box" />
        <div className="absolute inset-x-5 flex items-start justify-between gap-3" style={{ top: 'calc(var(--safe-top) + 1.125rem)' }}>
          <div className="pt-1.5">
            <h1 className="text-[2.375rem] leading-none short:text-[2rem]">Two Point Two</h1>
            <p className="mt-1.5 text-lg leading-snug tiny:hidden">A pit stop, with your fingers</p>
          </div>
          <RoundButton label="Settings" onPress={() => void navigate(SETTINGS)}><SettingsIcon /></RoundButton>
        </div>
        {save.unlocked ? <button type="button" className="btn btn-quiet absolute bottom-3 right-5 min-h-11 px-4 text-base" onClick={() => setChoosing(true)}>Change car</button> : null}
      </div>
      <main className="relative flex shrink-0 flex-col gap-1.5 bg-pit px-5 pt-1">
        <div className="flex items-center justify-between gap-2">
          <h2>
            <button type="button" className="btn btn-ghost -ml-2 h-11 min-h-11 flex-nowrap gap-1 whitespace-nowrap px-2 text-[min(1.3125rem,5.6vw)]" onClick={() => void navigate(tablePlace(today))}>
              {stopName(today, today)}
              <OnIcon />
            </button>
          </h2>
          <p className="whitespace-nowrap text-[min(1.0625rem,4.6vw)] font-semibold">{isReady ? 'one go left' : 'done for today'}</p>
        </div>
        <ol className={TABLE} aria-label="Today’s times">
          {lines.map(({ row, place }) => <TableRow key={`${row.name}-${row.isYou ?? false}`} row={row} place={place} />)}
          {isReady ? <TableLine place={table.length + 1} name="You" isYou>your go</TableLine> : null}
        </ol>
        {hidden > 0 ? <p className="text-base font-semibold">{`And ${hidden} more in the table`}</p> : null}
        {table.length - (isReady ? 0 : 1) <= 0 ? <p className="text-base leading-snug">{isReady ? 'Nobody else yet. Send yours after and see who’s quicker.' : 'Only you so far. Send it to somebody quick.'}</p> : null}
      </main>
      <Actions className="bg-pit pt-3">
        {isReady
          ? <button type="button" className="btn btn-primary min-h-[4.375rem] w-full text-3xl short:min-h-[3.875rem]" onClick={() => goTo(dailyPlayPlace(today))}>Box, box</button>
          : <button type="button" className="btn btn-primary min-h-[4.375rem] w-full text-3xl short:min-h-[3.875rem]" onClick={() => goTo(PRACTICE)}>Practice</button>}
        <div className="grid grid-cols-2 gap-3.5">
          {isReady
            ? <button type="button" className="btn bg-white" onClick={() => goTo(PRACTICE)}>Practice</button>
            : <button type="button" className="btn bg-white" onClick={() => void navigate(tablePlace(today))}>Today’s table</button>}
          <button type="button" className="btn bg-white" onClick={() => void navigate(TIMES)}>Your times</button>
        </div>
      </Actions>
      <CarSheet
        isOpen={isChoosing}
        car={save.car}
        onClose={() => setChoosing(false)}
        onPick={(car) => {
          game.change(now => ({ ...now, car }))
          setChoosing(false)
        }}
      />
    </Screen>
  )
}
