import type { MatchView, PenaltiesView, RoomView } from '@ld/roomsnug-core'
import type { MessageOf } from '@/hooks/use-room'
import { goalRows, GoalView } from '@ld/game'
import { DEFAULT_CONFIG, timed } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, Tag, TimerStrip } from '@ld/ui'
import { useState } from 'react'
import { ScreenActions } from '@/components/boxlid/Screen'
import { useCountdownHaptics } from '@/hooks/use-countdown-haptics'
import { nameOf, useRemaining, useRoomSend } from '@/hooks/use-room'

const config = DEFAULT_CONFIG
const ZONES = ['Top left', 'Top middle', 'Top right', 'Low left', 'Low middle', 'Low right']
const COLUMNS = ['Left', 'Middle', 'Right']
const SIDES = ['left', 'middle', 'right']
const column = (zone: number) => zone % 3

/** Who is shooting and who is in goal, big enough to read at arm's length, with the ball or the gloves to match. */
function RoleBanner({ shooting, rival, suddenDeath }: { shooting: boolean, rival: string, suddenDeath: boolean }) {
  return (
    <BoxPanel shadow role="status" className={`flex items-center gap-3 px-4 py-3 ${suddenDeath ? 'bg-error text-error-content' : shooting ? 'bg-primary text-primary-content' : 'bg-tile-2'}`}>
      <span className="text-[44px] leading-none" aria-hidden="true">{shooting ? '⚽' : '🧤'}</span>
      <span className="flex min-w-0 flex-col">
        <span className="ld-display text-[26px] leading-tight">{shooting ? 'YOU\'RE SHOOTING' : 'YOU\'RE IN GOAL'}</span>
        <span className="truncate text-sm font-bold">{`${shooting ? 'Against' : 'Facing'} ${rival}${suddenDeath ? '. Sudden death' : ''}`}</span>
      </span>
    </BoxPanel>
  )
}

/** The word for the score, so "Final scores" is not mistaken for the end of the game. */
function Score({ room, match, children }: { room: RoomView, match: MatchView, children?: React.ReactNode }) {
  return (
    <BoxPanel className="flex flex-col gap-1.5 px-3.5 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 flex-1 truncate text-[17px] font-bold">{nameOf(room, match.a, 'You')}</span>
        <span className="ld-display ld-tabular text-[30px] leading-none" aria-label={`${match.goals[0]} goals to ${match.goals[1]}`}>{`${match.goals[0]} : ${match.goals[1]}`}</span>
        <span className="min-w-0 flex-1 truncate text-right text-[17px] font-bold">{nameOf(room, match.b, 'You')}</span>
      </div>
      {children}
    </BoxPanel>
  )
}

function OtherMatches({ room, matches }: { room: RoomView, matches: MatchView[] }) {
  if (matches.length === 0)
    return null
  return (
    <section className="flex flex-col gap-1.5">
      <h2 className="rs-label">Other matches</h2>
      {matches.map(match => (
        <p key={match.a} className="ld-box flex items-center justify-between gap-2 px-2.5 py-1.5 text-sm font-bold">
          <span className="min-w-0 flex-1 truncate">{nameOf(room, match.a)}</span>
          <span className="ld-display ld-tabular">{`${match.goals[0]} : ${match.goals[1]}`}</span>
          <span className="min-w-0 flex-1 truncate text-right">{nameOf(room, match.b)}</span>
        </p>
      ))}
    </section>
  )
}

/**
 * A penalty. The shooter picks one of six spots and the keeper one of three sides, and each locks it in; neither
 * sees the other's until both are in or the time is up. Saved means the keeper covered the shot's side, high or low.
 */
export function PenaltiesScreen({ room, game }: { room: RoomView, game: PenaltiesView }) {
  const remaining = useRemaining(game.deadlineAt)
  const [aim, setAim] = useState<{ kick: number, zone: number } | null>(null)
  const shot = useRoomSend<MessageOf<'pens.choose'>>(game.kick, () => game.yourChoice !== null)
  const you = room.you
  // Ticks only while this player still has a choice to make.
  useCountdownHaptics(remaining, game.phase === 'aim' && game.yourChoice === null && shot.waiting === null)
  const match = game.matches.find(item => item.a === you || item.b === you)
  const others = game.matches.filter(item => item !== match)

  if (!match || !you) {
    return (
      <>
        <BoxPanel shadow role="status" className="px-4 py-3.5 text-[17px] font-bold">
          {game.bye === you ? 'An odd number of players, so you are watching this one.' : 'You are watching this game.'}
        </BoxPanel>
        <OtherMatches room={room} matches={game.matches} />
      </>
    )
  }

  if (game.phase === 'resolve' && match.last) {
    const { last } = match
    const shooting = last.shooter === you
    const rows = goalRows(!game.suddenDeath)
    // The kick that was just taken, in the goal it was taken in. A shot is a spot; a dive is a side.
    const marks: Record<number, string> = { [last.aim]: 'Shot' }
    for (let row = 0; row < rows; row++) {
      const spot = row * 3 + column(last.dive)
      marks[spot] = marks[spot] ? 'Shot + keeper' : 'Keeper'
    }
    return (
      <>
        <Score room={room} match={match} />
        <BoxPanel shadow role="status" className="flex flex-col items-start gap-1.5 px-4 py-3.5">
          <Tag tone="accent" tilt className="px-2 text-[13px]">{shooting ? 'Your shot' : 'Your dive'}</Tag>
          <h1 className="ld-display ld-pop text-[42px] leading-none">{last.goal ? 'Goal!' : 'Saved!'}</h1>
          <p className="text-sm font-semibold">
            {last.goal
              ? `${nameOf(room, last.shooter, 'You')} shot ${(rows === 2 ? ZONES[last.aim] : COLUMNS[column(last.aim)]).toLowerCase()}. The keeper dived ${SIDES[column(last.dive)]}.`
              : `Saved. The keeper covered the ${SIDES[column(last.aim)]} side${rows === 2 ? ', high or low' : ''}.`}
          </p>
        </BoxPanel>
        <GoalView rows={rows} columns={3} labels={rows === 2 ? ZONES : COLUMNS} picked={last.aim} marker="ball" marks={marks} danger={game.suddenDeath} />
        <OtherMatches room={room} matches={others} />
      </>
    )
  }

  if (match.done) {
    return (
      <>
        <Score room={room} match={match}><p className="text-center text-sm font-semibold">Your match is over. Waiting for the others.</p></Score>
        <OtherMatches room={room} matches={others} />
      </>
    )
  }

  const shooting = (game.kick % 2 === 0 ? match.a : match.b) === you
  const rival = nameOf(room, match.a === you ? match.b : match.a)
  const sentZone = game.yourChoice ?? shot.waiting?.zone ?? null
  const picked = sentZone ?? (aim?.kick === game.kick ? aim.zone : null)
  const done = sentZone !== null
  // A shooter sees six spots (three in sudden death). A keeper only ever sees three sides, because the save is by side.
  const rows = goalRows(shooting && !game.suddenDeath)
  const labels = rows === 2 ? ZONES : COLUMNS
  const kickMs = game.suddenDeath ? config.penalties.suddenDeathKickMs : config.penalties.kickMs

  return (
    <>
      <RoleBanner shooting={shooting} rival={rival} suddenDeath={game.suddenDeath} />
      <Score room={room} match={match} />
      <GoalView
        rows={rows}
        columns={3}
        labels={labels}
        picked={picked === null ? null : rows === 2 ? picked : column(picked)}
        marker={shooting ? 'ball' : 'gloves'}
        danger={game.suddenDeath}
        label={shooting ? 'Pick where to shoot' : 'Pick which side to dive'}
        disabled={done}
        onPick={spot => setAim({ kick: game.kick, zone: spot })}
      />
      <TimerStrip totalMs={timed(kickMs, room.extraTime, config)} remainingMs={remaining} />
      <p className="text-sm font-semibold">
        {shooting ? `Pick a spot, then shoot. ${rival} dives at the same moment.` : `Pick a side to dive. A shot to that side, high or low, is saved. ${rival} shoots at the same moment.`}
      </p>
      <ScreenActions>
        <BoxButton
          tone="ink"
          size="lg"
          disabled={picked === null}
          busy={done}
          busyLabel="Locked in"
          onClick={() => {
            if (picked === null)
              return
            shot.send({ t: 'pens.choose', kick: game.kick, zone: picked })
          }}
        >
          {shooting ? 'Shoot' : 'Dive'}
        </BoxButton>
      </ScreenActions>
    </>
  )
}
