import type { Row } from '@/lib/race/standings'
import type { Today } from '@/lib/race/use-race'
import { gapWords, seasonOf } from '@ld/one-lap-core'
import { Link, useNavigate } from 'react-router'
import { CrewSwitch } from '@/components/CrewSwitch'
import { LapRows } from '@/components/LapRows'
import { Screen, ScreenActions, TitleBar } from '@/components/Screen'
import { TrackMap } from '@/components/TrackMap'
import { useChosenCrew } from '@/lib/race/crew-choice'
import { chooseRival, useRival, useSender } from '@/lib/race/rival'
import { standingsOf } from '@/lib/race/standings'
import { useSettings } from '@/lib/settings'
import { clockLeft, dayName, listNames, whose } from '@/lib/words'
import { AskForMessages } from './AskForMessages'

/** Everybody's best lap of today's track. Tap a name to race that ghost. */
export function TableScreen({ today, now, onBack }: { today: Today, now: number, onBack: () => void }) {
  const navigate = useNavigate()
  const { pace } = useSettings()
  const crew = useChosenCrew(today.crews)
  const sender = useSender(today.day)
  const { rows, notDriven } = standingsOf(today, crew, pace, sender)
  const picked = useRival(today.day)
  const { name, points } = today.track!

  const mine = rows.findIndex(row => row.isMe)
  // The one tapped, or whoever is just ahead of you, or if that is nobody then whoever is just behind.
  const rival = rows.find(row => row.id === picked && !row.isMe) ?? rows[mine === -1 ? rows.length - 1 : mine === 0 ? 1 : mine - 1]
  const absent = notDriven.filter(person => !person.isMe).map(person => person.name)
  const hasCorners = today.me.seasons.includes(seasonOf(today.day).id) && mine !== -1 && rows.length > 1
  const off = (row: Row) => (row === rows[0] ? null : `${gapWords(row.lap.steps - rows[0]!.lap.steps)} off`)

  return (
    <Screen onBack={onBack}>
      <TitleBar title={name} onBack={onBack} />
      <main className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain bg-paper text-tarmac">
        <section className="sand-stripes flex h-55 items-center gap-2 border-b-[6px] border-you px-4 py-2 short:h-40">
          <TrackMap points={points} width={200} height={198} road={15} label={`Map of ${name}`} className="h-full min-w-0 flex-1" />
          <div className="w-38 shrink-0">
            <p className="text-lg font-bold">{dayName(today.day)}</p>
            <p className="font-race text-6xl font-extrabold leading-[0.9]">{clockLeft(today.closesAt - now)}</p>
            <p className="text-[1.0625rem] font-bold">until it closes</p>
          </div>
        </section>
        <section className="px-4.5 pb-5 pt-3.5">
          <div className="mb-1.5 flex min-h-12 items-center justify-between gap-3">
            <h2 className="truncate font-race text-3xl font-extrabold">{crew?.name ?? 'Today'}</h2>
            <CrewSwitch crews={today.crews} chosen={crew} />
          </div>
          {pace === 'slower' ? <p className="mb-2 font-semibold">The slower car’s own table.</p> : null}
          {rows.length > 0
            ? <LapRows rows={rows} under={off} isPicked={row => row === rival} onPick={row => chooseRival(today.day, row.id)} />
            : <p className="py-2 text-lg font-semibold">Nobody’s been round yet. You could be first.</p>}
          {absent.length > 0 ? <p className="px-3 pt-3 text-[1.0625rem] font-semibold leading-snug">{`${listNames(absent)} ${absent.length === 1 ? 'hasn’t' : 'haven’t'} driven yet`}</p> : null}
          {rows.some(row => !row.isMe) ? <p className="pt-3">Tap a name to race their ghost.</p> : null}
          {hasCorners ? <Link to={`/corners/${today.day}`} className="btn btn-words -ml-2">Corner by corner</Link> : null}
          {crew ? null : <Link to="/groups" className="btn btn-side mt-3 w-full">Race your mates</Link>}
          {crew && crew.members.length > 1 ? <AskForMessages /> : null}
        </section>
      </main>
      <ScreenActions className="bg-paper text-tarmac">
        <button
          type="button"
          className="btn btn-neutral btn-go"
          onClick={() => {
            if (rival)
              chooseRival(today.day, rival.id)
            void navigate(`/drive/${today.day}`)
          }}
        >
          <span className="truncate">{rival ? `Race ${whose(rival.name)} ghost` : 'Drive'}</span>
        </button>
      </ScreenActions>
    </Screen>
  )
}
