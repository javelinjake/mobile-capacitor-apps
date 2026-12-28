import type { Pace } from '@ld/one-lap-core'
import type { Row } from '@/lib/race/standings'
import type { Race } from '@/lib/race/use-race'
import { cornersOf, cornerSteps, gapWords, trailOf } from '@ld/one-lap-core'
import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { TrackMap } from '@/components/TrackMap'
import { useChosenCrew } from '@/lib/race/crew-choice'
import { chooseRival, useRival, useSender } from '@/lib/race/rival'
import { myBest, standingsOf } from '@/lib/race/standings'
import { useSettings } from '@/lib/settings'
import { whose } from '@/lib/words'

interface CornerRow { number: number, way: 'left' | 'right', at: number, mine: number, theirs: number }

/** The lap cut up by corner, yours beside theirs. The pieces meet, so they add up to the whole of the gap. */
function useCornerRows({ track }: Race, pace: Pace, mine: Row['lap'] | null, theirs: Row['lap'] | undefined): CornerRow[] {
  return useMemo(() => {
    const [me, them] = [mine, theirs].map(lap => lap && trailOf(track, lap.changes, pace))
    if (!me || !them)
      return []
    const corners = cornersOf(track)
    const [mySteps, theirSteps] = [cornerSteps(corners, me.reached, me.steps), cornerSteps(corners, them.reached, them.steps)]
    return corners.map(({ number, way, at }, i) => ({ number, way, at, mine: mySteps[i]!, theirs: theirSteps[i]! }))
  }, [track, pace, mine, theirs])
}

/** Where you are quicker than a mate, and where you are not. Comes with a season. */
export function CornersScreen({ race, onBack }: { race: Race, onBack: () => void }) {
  const navigate = useNavigate()
  const { track } = race
  const { pace } = useSettings()
  const crew = useChosenCrew(race.crews)
  const mates = standingsOf(race, crew, pace, useSender(track.id)).rows.filter(row => !row.isMe)
  const picked = useRival(track.id)
  const rival = mates.find(row => row.id === picked) ?? mates[0]
  const best = myBest(race, pace)
  const rows = useCornerRows(race, pace, best, rival?.lap)

  return (
    <Screen onBack={onBack}>
      <TitleBar title={track.name} onBack={onBack} />
      <ScreenBody className="!px-0">
        <div className="sand-stripes h-64 shrink-0 border-b-[6px] border-you p-3 text-tarmac short:h-48">
          <TrackMap points={track.points} width={340} height={240} road={18} gap={32} label={`Map of ${track.name}, with its corners numbered`} className="size-full">
            {({ place, out }) => rows.map(({ number, way, at }) => {
              const [x, y] = place(...track.points[at]!)
              // On the outside of the bend, so the two halves of a chicane are on either side of the road.
              const [ox, oy] = out(at).map(part => part * (way === 'left' ? 21 : -21)) as [number, number]
              return (
                <g key={number} transform={`translate(${x + ox} ${y + oy})`}>
                  <circle r="9.5" className="fill-you" />
                  <text textAnchor="middle" dy="4.5" className="fill-tarmac text-[13px] font-bold">{number}</text>
                </g>
              )
            })}
          </TrackMap>
        </div>
        <div className="px-4.5 pt-4">
          {rows.length === 0
            ? <p className="py-4 text-lg font-semibold leading-snug">{best ? 'Nobody else has been round this one, so there’s nothing to compare with.' : 'Drive a lap first, and this shows where the time went.'}</p>
            : (
                <>
                  <h2 className="font-race text-3xl font-extrabold">{`You and ${rival!.name}`}</h2>
                  <table className="mt-1 w-full text-lg">
                    <thead>
                      <tr className="text-[0.9375rem] font-bold">
                        <th scope="col" className="py-1.5 text-left">Corner</th>
                        <th scope="col" className="text-right">You</th>
                        <th scope="col" className="text-right"><span className="inline-block max-w-20 truncate align-bottom">{rival!.name}</span></th>
                        <th scope="col" className="w-26 text-right">Between you</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map(({ number, way, mine, theirs }) => (
                        <tr key={number} className="border-t-2 border-line">
                          <th scope="row" className="py-2 text-left font-semibold">{`${number}, ${way}`}</th>
                          <td className="text-right">{gapWords(mine, 2)}</td>
                          <td className="text-right">{gapWords(theirs, 2)}</td>
                          <td className="pl-2 text-right"><Between steps={mine - theirs} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {mates.length > 1 ? <Others mates={mates} rival={rival!} track={track.id} /> : null}
                </>
              )}
        </div>
      </ScreenBody>
      <ScreenActions>
        <button type="button" className="btn btn-primary btn-go" onClick={() => void navigate(`/drive/${track.id}`)}>
          <span className="truncate">{rival && best ? `Race ${whose(rival.name)} ghost` : 'Drive'}</span>
        </button>
      </ScreenActions>
    </Screen>
  )
}

function Between({ steps }: { steps: number }) {
  if (steps === 0)
    return 'level'
  return <span className={`inline-block rounded-lg px-2 text-base font-bold ${steps < 0 ? 'bg-up' : 'bg-down'}`}>{`${gapWords(steps, 2)} ${steps < 0 ? 'up' : 'down'}`}</span>
}

function Others({ mates, rival, track }: { mates: readonly Row[], rival: Row, track: string }) {
  return (
    <div className="mt-5" role="group" aria-label="Compare with">
      <p className="mb-2 font-semibold">Somebody else?</p>
      <div className="flex flex-wrap gap-2">
        {mates.map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={id === rival.id} className="btn min-h-11 border-0 bg-tile text-paper aria-pressed:bg-you aria-pressed:text-tarmac" onClick={() => chooseRival(track, id)}>{name}</button>
        ))}
      </div>
    </div>
  )
}
