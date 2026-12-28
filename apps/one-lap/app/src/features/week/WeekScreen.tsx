import type { Crew, TrackTable, WeekResponse } from '@ld/one-lap-core'
import { Link } from 'react-router'
import { CarPicture } from '@/components/CarPicture'
import { CrewSwitch } from '@/components/CrewSwitch'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { useChosenCrew } from '@/lib/race/crew-choice'
import { problemWords } from '@/lib/race/refusal'
import { useWeek } from '@/lib/race/use-crews'
import { useSettings } from '@/lib/settings'
import { useInviteSender } from '@/lib/share/use-send'
import { dayName, shortDayName } from '@/lib/words'
import { lastWeekWords, rulesWords } from './week-words'

/** With more days gone than this there is no room for today, which has no points in it yet anyway. */
const ROOM_FOR_TODAY = 3
/** Cars on show under the table. */
const MOST_CARS = 5

/** A group's points since Monday. */
export function WeekScreen({ table, onBack }: { table: TrackTable, onBack: () => void }) {
  const crew = useChosenCrew(table.crews)
  const { pace } = useSettings()
  const { data: week, error, refetch } = useWeek(crew?.id, pace)
  const send = useInviteSender()

  if (!crew)
    return <NoCrew onBack={onBack} />
  return (
    <Screen onBack={onBack}>
      <TitleBar title={crew.name} onBack={onBack} end={<Link to="/groups" className="btn btn-words shrink-0">Groups</Link>} />
      <ScreenBody>
        <p className="text-[1.0625rem] leading-snug">{`${rulesWords(crew.members.length)} Starts again on Monday.${pace === 'slower' ? ' This is the slower car’s own table.' : ''}`}</p>
        <div className="-ml-2"><CrewSwitch crews={table.crews} chosen={crew} /></div>
        {week
          ? <Points week={week} me={table.me.id} />
          : error
            ? (
                <div className="flex flex-col gap-3 py-6">
                  <p role="alert" className="text-lg font-semibold">{problemWords(error)}</p>
                  <button type="button" className="btn btn-side" onClick={() => void refetch()}>Try again</button>
                </div>
              )
            : <p role="status" className="py-6 text-lg">Adding it up</p>}
        {week ? <LastWeek week={week} crew={crew} me={table.me.id} /> : null}
      </ScreenBody>
      <ScreenActions>
        <button type="button" className="btn btn-primary btn-go" onClick={() => void send(crew)}>Ask someone else in</button>
      </ScreenActions>
    </Screen>
  )
}

function NoCrew({ onBack }: { onBack: () => void }) {
  return (
    <Screen onBack={onBack}>
      <TitleBar title="This week" onBack={onBack} />
      <ScreenBody className="justify-center">
        <p className="text-center text-xl font-semibold leading-snug">A week’s table is for a group. Start one, and first place each day is worth the most points.</p>
      </ScreenBody>
      <ScreenActions><Link to="/groups" className="btn btn-primary btn-go">Race your mates</Link></ScreenActions>
    </Screen>
  )
}

const namesIn = (week: WeekResponse, me: string) => (id: string) => id === me ? 'You' : week.drivers.find(driver => driver.id === id)?.name ?? 'Somebody'

function Points({ week, me }: { week: WeekResponse, me: string }) {
  const nameOf = namesIn(week, me)
  const gone = week.days.indexOf(week.today)
  const hasToday = gone <= ROOM_FOR_TODAY
  const days = week.days.slice(0, gone)
  return (
    <>
      <table className="-mx-2 mt-4 w-[calc(100%+1rem)] table-fixed border-separate border-spacing-0 text-lg">
        <thead>
          <tr className="text-[0.9375rem] font-bold">
            <th scope="col" className="w-7"><span className="sr-only">Place</span></th>
            <th scope="col" className="text-left"><span className="sr-only">Name</span></th>
            {days.map(day => <th key={day} scope="col" className="w-[2.35rem] pb-1.5 text-center max-[350px]:w-7 max-[350px]:text-sm"><abbr title={dayName(day)} className="no-underline">{shortDayName(day)}</abbr></th>)}
            {hasToday ? <th scope="col" className="w-14 pb-1.5 text-center">Today</th> : null}
            <th scope="col" className="w-13 pb-1.5 pr-2.5 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {week.rows.map(({ userId, points, total, place }) => (
            <tr key={userId} className={userId === me ? 'bg-you text-tarmac' : ''}>
              <td className="rounded-l-field py-2 pl-2.5 font-race text-[1.625rem] font-extrabold leading-none">{place}</td>
              <th scope="row" className="truncate py-2 pl-2 text-left font-semibold">{nameOf(userId)}</th>
              {days.map((day, i) => <td key={day} className="text-center">{points[i] ?? <span aria-label="Did not drive">–</span>}</td>)}
              {hasToday ? <td className="text-center text-base">open</td> : null}
              <td className="rounded-r-field pr-2.5 text-right font-race text-[1.625rem] font-extrabold leading-none">{total}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {hasToday ? null : <p className="pt-3 text-[1.0625rem]">Today’s points come when it closes at midnight.</p>}
    </>
  )
}

function LastWeek({ week, crew, me }: { week: WeekResponse, crew: Crew, me: string }) {
  const nameOf = namesIn(week, me)
  const words = lastWeekWords(week.last, nameOf, me)
  if (!words || !week.last)
    return null
  const { winners } = week.last
  const cars = [...week.drivers].sort((a, b) => Number(winners.includes(b.id)) - Number(winners.includes(a.id))).slice(0, MOST_CARS)
  return (
    <section className="mt-auto pt-8">
      <h2 className="font-race text-3xl font-extrabold text-you">Last week</h2>
      <p className="text-lg leading-snug">{words}</p>
      <ul className="mt-4 flex justify-around" aria-label={`Cars in ${crew.name}`}>
        {cars.map(({ id, colour }) => (
          <li key={id}><CarPicture colour={colour} hasGoldWing={winners.includes(id)} className="h-16" label={`${nameOf(id)}${winners.includes(id) ? ', gold wing' : ''}`} /></li>
        ))}
      </ul>
    </section>
  )
}
