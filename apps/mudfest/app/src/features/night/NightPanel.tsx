import type { DayResult, FieldIndex } from '@ld/mudfest-core'
import type { FestivalView } from '@/lib/game/festival'
import { DAYS, FIELDS, hiring, MOOD, starsOf, worstMoans } from '@ld/mudfest-core'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { Panel, Stars, Title } from '@/components/poster'
import { playSound } from '@/lib/audio'
import { haptics } from '@/lib/feedback'
import { festival } from '@/lib/game/game'
import { cash, DAY_NAMES, FIELD_WORDS, MOAN_WORDS, muckWords, tipWords } from '@/lib/words'

const BARS = 40

/** The day's mood from opening to closing, a bar for every four and a half seconds of it. */
function MoodLine({ result }: { result: DayResult }) {
  const { line } = result
  const bars = Array.from({ length: BARS }, (_, i) => {
    const part = line.slice(Math.floor(i * line.length / BARS), Math.max(Math.floor(i * line.length / BARS) + 1, Math.floor((i + 1) * line.length / BARS)))
    return part.reduce((sum, mood) => sum + mood, 0) / Math.max(1, part.length)
  })
  const [, , three] = MOOD.stars
  return (
    <div role="img" aria-label={`Mood through the day. ${Math.round(result.mood * 100)} out of 100 on average`} className="relative flex h-16 items-end gap-0.5">
      {bars.map((mood, i) => (
        // The bars are the day in order; there is nothing else to know them by.
        // eslint-disable-next-line react/no-array-index-key
        <span key={i} className={`flex-1 rounded-t-[2px] ${mood >= three ? 'bg-primary' : mood >= MOOD.stars[0] ? 'bg-mud' : 'bg-base-300'}`} style={{ height: `${Math.max(4, mood * 100)}%` }} />
      ))}
      <span className="absolute inset-x-0 border-t-2 border-dashed border-base-content/40" style={{ bottom: `${three * 100}%` }} aria-hidden="true" />
    </div>
  )
}

/** The silly numbers: only the ones there is something to say about, the best three. */
function facts({ tally, muddiest }: DayResult): { what: string, much: string }[] {
  return [
    { rank: tally.bestRun >= 3 ? 9 : 0, what: 'Pulled out in a row', much: `${tally.bestRun}` },
    { rank: tally.rides > 0 ? 7 : 0, what: 'Longest slide', much: `${Math.round(tally.longest)} metres` },
    { rank: tally.shifted > 6 ? 8 : 0, what: 'Mud shifted', much: `${Math.round(tally.shifted)} barrows` },
    { rank: tally.wellies > 0 ? 6 : 0, what: 'Wellies left behind', much: `${tally.wellies}` },
    { rank: tally.flops > 0 ? 5 : 0, what: 'Belly flops', much: `${tally.flops}` },
    { rank: 4, what: 'Muddiest person', much: muckWords(muddiest.muck) },
  ].filter(({ rank }) => rank > 0).sort((a, b) => b.rank - a.rank).slice(0, 3)
}

function useStarSounds(stars: number) {
  useEffect(() => {
    const timers = Array.from({ length: stars }, (_, i) => setTimeout(() => {
      playSound('star')
      haptics.tick('medium')
    }, 260 * (i + 1)))
    return () => timers.forEach(clearTimeout)
  }, [stars])
}

/** Friday or Saturday is done: stars, what they moaned about, and one thing to try. */
export function NightPanel({ view }: { view: FestivalView }) {
  const { weekend } = view
  const result = weekend?.results.at(-1)
  useStarSounds(result?.stars ?? 0)
  if (!weekend || !result)
    return null
  const moans = worstMoans(result.moans)
  return (
    <Panel className="min-h-0">
      <div className="flex items-center justify-between gap-3">
        <Title>{`${DAY_NAMES[weekend.day]}’s done`}</Title>
        <Stars of={result.stars} pops className="size-10" />
      </div>
      <div className="-mx-4 flex min-h-0 flex-col gap-3 overflow-y-auto px-4">
        <MoodLine result={result} />
        <p className="text-base">
          {`Took ${cash(result.took)}. `}
          <b className="text-primary">{cash(weekend.money)}</b>
          {' in the tin.'}
        </p>
        <Facts result={result} />
        <div className="rounded-box bg-base-200 px-3 py-2">
          <h2 className="text-sm font-semibold text-base-content/70">What they moaned about</h2>
          <ul>{moans.length > 0 ? moans.map(moan => <li key={moan} className="text-base font-semibold">{MOAN_WORDS[moan].said}</li>) : <li className="text-base font-semibold">Nothing. Nobody moaned at all</li>}</ul>
          <p className="mt-1 text-base text-primary">{tipWords(result)}</p>
        </div>
      </div>
      <button
        type="button"
        className="btn btn-primary mf-big h-auto flex-col gap-0 py-2"
        onClick={() => {
          festival.nextDay()
          playSound('sent')
        }}
      >
        {`On to ${DAY_NAMES[weekend.day + 1]}`}
        <span className="text-sm font-medium">{`${cash(DAYS[weekend.day + 1]?.tickets ?? 0)} of tickets sold already`}</span>
      </button>
    </Panel>
  )
}

function Facts({ result }: { result: DayResult }) {
  return (
    <dl className="grid gap-1">
      {facts(result).map(({ what, much }) => (
        <div key={what} className="flex justify-between gap-3 text-base">
          <dt className="text-base-content/80">{what}</dt>
          <dd className="text-right font-bold">{much}</dd>
        </div>
      ))}
    </dl>
  )
}

/** What the last weekend has to say about the next field along. */
function nextField(view: FestivalView): { field: FieldIndex, can: boolean, says: string } | null {
  const { career } = view
  const field = ([1, 2] as const).find(one => !career.fields.includes(one))
  if (!field)
    return null
  const { price, stars } = FIELDS[field]
  const { name } = FIELD_WORDS[field]
  const how = hiring(career, field)
  return {
    field,
    can: how === 'yes',
    says: how === 'yes' ? `You can afford ${name}` : how === 'stars' ? `${name} wants ${stars} stars and ${cash(price)} from one weekend` : `${name} costs ${cash(price)}. Not this year`,
  }
}

/** Sunday night: three days of stars, and a worse field if you have earned one. */
export function EndPanel({ view }: { view: FestivalView }) {
  const { weekend, career } = view
  const total = weekend ? starsOf(weekend) : 0
  useStarSounds(Math.min(3, total))
  useEffect(() => playSound('cheer'), [])
  if (!weekend)
    return null
  const next = nextField(view)
  return (
    <Panel className="min-h-0">
      <div>
        <Title>That’s the lot</Title>
        <p className="text-base">{`${total} out of 9 stars. ${cash(weekend.money)} in the tin.`}</p>
      </div>
      <div className="-mx-4 flex min-h-0 flex-col gap-3 overflow-y-auto px-4">
        <ul className="grid gap-1.5">
          {weekend.results.map((result, day) => (
            <li key={DAY_NAMES[day]} className="flex items-center justify-between rounded-box bg-base-200 px-3 py-2">
              <span className="text-lg font-semibold">{DAY_NAMES[day]}</span>
              <Stars of={result.stars} className="size-7" />
            </li>
          ))}
        </ul>
        {weekend.results.at(-1) ? <Facts result={weekend.results.at(-1)!} /> : null}
        {next ? <p className={`text-base font-semibold ${next.can ? 'text-primary' : ''}`}>{next.says}</p> : null}
      </div>
      {next?.can
        ? (
            <button
              type="button"
              className="btn btn-primary mf-big"
              onClick={() => {
                if (festival.hire(next.field)) {
                  playSound('gates')
                  festival.startOver(next.field)
                }
              }}
            >
              {`Hire ${FIELD_WORDS[next.field].name}, ${cash(FIELDS[next.field].price)}`}
            </button>
          )
        : null}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={`btn col-span-2 min-h-14 text-lg ${next?.can ? 'btn-neutral' : 'btn-primary'}`} onClick={() => festival.startOver(weekend.field)}>Do it all again</button>
        {career.fields.length > 1 ? <Link to="/fields" className="btn btn-neutral min-h-14 text-lg">Another field</Link> : null}
        <button type="button" className={`btn btn-neutral min-h-14 text-lg ${career.fields.length > 1 ? '' : 'col-span-2'}`} onClick={() => festival.goHome()}>Home</button>
      </div>
    </Panel>
  )
}
