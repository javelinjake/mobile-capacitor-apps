import type { GameResponse } from '@ld/pixel-pitch-core'
import type { ReactNode } from 'react'
import type { CupTieState } from '../lib/cup-ties'
import { dayIndex, nextCalendarDay, shelfCapacity } from '@ld/pixel-pitch-core'
import { nextRival } from '../lib/club'
import { useCupTies } from '../lib/cup-ties'
import { useServerNow } from '../lib/server-clock'
import { useGameConfig } from '../queries/use-game'
import { Countdown } from './Countdown'

const HOUR = 60 * 60_000
const DAY = 24 * HOUR

function Row({ label, children }: { label: string, children: ReactNode }) {
  return (
    <li className="flex min-h-10 items-center justify-between gap-3 px-3">
      <span className="min-w-0 truncate">{label}</span>
      <span className="shrink-0 font-semibold text-primary tabular-nums">{children}</span>
    </li>
  )
}

/** A cup's next tie and its countdown. Once a tie can be played it is in the To do list instead. */
function CupRow({ label, tie, now }: { label: string, tie: CupTieState, now: number }) {
  if (tie.ready)
    return null
  return <Row label={`Next ${label}`}><Countdown to={tie.at} now={now} /></Row>
}

/**
 * What is coming, at the foot of the club screen, each with its countdown: the next match, the stadium filling, the
 * next pack, the next cup ties and the next day of the login streak. A reason to come back, and when. Only what has a
 * countdown: a full shelf or a full stadium is something to do, and is in the To do list or on the Collect button.
 */
export function NextUp({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const now = useServerNow(game)
  const { state } = game.club
  const { idle } = state
  const rival = nextRival(game, config)
  const capHours = idle.hasPass ? config.stadium.capHoursWithPass : config.stadium.capHours
  const stadiumFullAt = idle.stadiumCollectedAt + capHours * HOUR
  const shelfFull = idle.shelfPacks >= shelfCapacity(idle, config)
  const nextPackAt = idle.shelfClockAt + config.shelf.intervalMinutes * 60_000
  const today = dayIndex(now, config)
  const tomorrow = (today + 1) * DAY + config.daily.dayStartOffsetMinutes * 60_000
  const streakDone = nextCalendarDay(state.calendar, today) === null
  const cups = useCupTies(game, now, config)

  return (
    <section className="flex flex-col gap-1.5" aria-label="Coming up">
      <span className="pp-label">Coming up</span>
      <ul className="flex flex-col bg-base-100 py-1 shadow-[inset_0_0_0_2px_var(--color-slate)] [&>li+li]:border-t-2 [&>li+li]:border-slate">
        <Row label={`Next match v ${rival.name}`}><Countdown to={state.league.nextKickoffAt} now={now} /></Row>
        {now < stadiumFullAt ? <Row label="Stadium full"><Countdown to={stadiumFullAt} now={now} /></Row> : null}
        {shelfFull ? null : <Row label="Next pack"><Countdown to={nextPackAt} now={now} /></Row>}
        {cups?.level ? <CupRow label="cup tie" tie={cups.level} now={now} /> : null}
        {cups?.allComers ? <CupRow label="All-Comers tie" tie={cups.allComers} now={now} /> : null}
        {streakDone ? <Row label={`Streak day ${(state.calendar.streak % 7) + 1}`}><Countdown to={tomorrow} now={now} /></Row> : null}
      </ul>
    </section>
  )
}
