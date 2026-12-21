import type { RoastieDish, RoastieView, RoomView } from '@ld/roomsnug-core'
import type { MessageOf } from '@/hooks/use-room'
import { DEFAULT_CONFIG, timed } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, Tag, TimerStrip } from '@ld/ui'
import { PlayerName, ProgressFooter } from '@/components/boxlid/PlayerBits'
import { ScoresSoFar } from '@/components/boxlid/ScoreTable'
import { Heading, ScreenActions } from '@/components/boxlid/Screen'
import { useCountdownHaptics } from '@/hooks/use-countdown-haptics'
import { isHost, listNames, nameOf, playerOf, useRemaining, useRoomSend } from '@/hooks/use-room'
import { sendToRoom } from '@/lib/room/client'
import { DishPicture } from './DishPicture'

const config = DEFAULT_CONFIG

function RoundHeader({ game, children }: { game: RoastieView, children?: React.ReactNode }) {
  return (
    <BoxPanel shadow className="flex flex-col items-start gap-1.5 px-4 py-3.5">
      {game.final
        ? <Tag tone="accent" tilt className="px-2 text-[13px]">{`Last round: points x${game.multiplier}`}</Tag>
        : <span className="rs-label">{`Round ${game.round + 1} of ${game.rounds}`}</span>}
      <Heading size="lg">{game.menu?.title ?? 'The menu'}</Heading>
      {children}
    </BoxPanel>
  )
}

/**
 * The menu goes round. Talk it over, then pick a dish in secret: have it to yourself and its points are yours, share
 * it and nobody scores. A pick can be changed until the time is up. Everyone sees who has decided, never what.
 */
export function RoastiePick({ room, game }: { room: RoomView, game: RoastieView }) {
  const remaining = useRemaining(game.deadlineAt)
  // Shown at once on a tap, before the server confirms, and kept through a dropped line. Keyed to the round.
  const picking = useRoomSend<MessageOf<'roastie.pick'>>(game.round, message => game.yourPick === message.dishId)
  const you = room.you
  const playing = you !== null && game.players.includes(you)
  const pick = picking.waiting?.dishId ?? game.yourPick
  useCountdownHaptics(remaining, playing && pick === null)
  const decided = pick !== null && you ? [...new Set([...game.decided, you])] : game.decided

  return (
    <>
      <RoundHeader game={game}>
        <p className="text-sm font-semibold">{playing ? 'A dish to yourself scores. If two of you go for it, nobody does.' : 'You\'re watching this game.'}</p>
      </RoundHeader>
      <TimerStrip totalMs={timed(config.roastie.pickMs, room.extraTime, config)} remainingMs={remaining} />
      <div className="flex flex-col gap-2" role="group" aria-label="The menu">
        {(game.menu?.dishes ?? []).map((dish) => {
          const yours = pick === dish.id
          return (
            <button
              key={dish.id}
              type="button"
              aria-pressed={yours}
              aria-disabled={!playing || undefined}
              className={`ld-box-press ld-box-focus flex min-h-[76px] items-center gap-3 border-[3px] border-base-content px-2 py-1.5 text-left ${yours ? 'ld-box-shadow bg-tile-2' : 'bg-base-100'}`}
              onClick={() => {
                if (!playing || yours)
                  return
                picking.send({ t: 'roastie.pick', round: game.round, dishId: dish.id })
              }}
            >
              <DishPicture id={dish.id} size={60} className="shrink-0" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="break-words text-[19px] font-bold leading-tight">{dish.name}</span>
                {yours ? <Tag className="mt-1 self-start">Your fork</Tag> : null}
              </span>
              <span className="ld-display ld-tabular shrink-0 text-right text-[28px] leading-none">
                {dish.points * game.multiplier}
                <span className="block font-sans text-xs font-bold">{game.multiplier > 1 ? `${dish.points} x${game.multiplier}` : dish.points === 1 ? 'point' : 'points'}</span>
              </span>
            </button>
          )
        })}
      </div>
      <p className="text-sm font-semibold">{playing ? (pick ? 'You can still change your mind until the time is up.' : 'Tap a dish. You can change your mind.') : 'Picks are revealed when the time is up.'}</p>
      <ProgressFooter room={room} players={game.players} done={decided} verb="decided" className="mt-auto" />
    </>
  )
}

type Outcome = 'alone' | 'clash' | 'none'

function outcomeOf(game: RoastieView, dish: RoastieDish): { forks: string[], outcome: Outcome } {
  const forks = game.players.filter(id => game.reveal?.picks[id] === dish.id)
  return { forks, outcome: forks.length === 0 ? 'none' : forks.length === 1 ? 'alone' : 'clash' }
}

/** Your round in one line, for the top of the reveal. */
function yourLine(room: RoomView, game: RoastieView): { title: string, detail: string } {
  const you = room.you
  const reveal = game.reveal
  if (!reveal || !you || !game.players.includes(you))
    return { title: `Round ${game.round + 1}`, detail: 'Here is who went for what.' }
  const dish = game.menu?.dishes.find(item => item.id === reveal.picks[you])
  if (!dish)
    return { title: 'No pick', detail: 'You didn\'t pick in time, so you went hungry.' }
  const others = game.players.filter(id => id !== you && reveal.picks[id] === dish.id).map(id => nameOf(room, id))
  if (others.length > 0)
    return { title: 'Clash!', detail: `You and ${listNames(others)} all went for the ${dish.name.toLowerCase()}. Nobody gets it.` }
  return { title: 'All yours!', detail: `Nobody else went for the ${dish.name.toLowerCase()}. +${reveal.gained[you] ?? 0}` }
}

const OUTCOME_TAG: Record<Outcome, (points: number) => string> = {
  alone: points => `+${points}`,
  clash: () => 'Clash',
  none: () => 'Untouched',
}

/** Forks down: every dish with the names of whoever went for it, what it scored, and the scores so far. */
export function RoastieReveal({ room, game }: { room: RoomView, game: RoastieView }) {
  const remaining = useRemaining(game.deadlineAt)
  const reveal = game.reveal
  if (!reveal || !game.menu)
    return null
  const line = yourLine(room, game)
  const noPick = game.players.filter(id => reveal.picks[id] === undefined)
  const last = game.round + 1 >= game.rounds
  let delay = 0

  return (
    <>
      <BoxPanel shadow role="status" className="flex flex-col items-start gap-1 px-4 py-3">
        <span className="rs-label">{`${game.final ? 'Last round' : `Round ${game.round + 1} of ${game.rounds}`}: ${game.menu.title}`}</span>
        <h1 className="ld-display ld-pop text-[36px] leading-none">{line.title}</h1>
        <p className="text-sm font-semibold">{line.detail}</p>
      </BoxPanel>

      <ul className="flex flex-col gap-1.5" aria-label="Who went for what">
        {game.menu.dishes.map((dish) => {
          const { forks, outcome } = outcomeOf(game, dish)
          return (
            <li key={dish.id} className={`flex flex-col gap-1.5 border-[3px] border-base-content px-2 py-1.5 ${outcome === 'alone' ? 'bg-tile-1' : outcome === 'clash' ? 'bg-base-100' : 'border-dashed bg-base-100'}`}>
              <div className="flex items-center gap-2.5">
                <DishPicture id={dish.id} size={44} className="shrink-0" />
                <span className="min-w-0 flex-1 break-words text-base font-bold">{dish.name}</span>
                <Tag tone={outcome === 'alone' ? 'accent' : undefined} className="shrink-0 normal-case">{OUTCOME_TAG[outcome](dish.points * reveal.multiplier)}</Tag>
              </div>
              {forks.length > 0
                ? (
                    <div className="flex flex-wrap gap-x-3 gap-y-1 pl-1">
                      {forks.map(id => (
                        <span key={id} className="ld-pop text-sm" style={{ '--ld-delay': `${(delay++) * 90}ms` } as React.CSSProperties}>
                          <PlayerName room={room} player={playerOf(room, id)} you={id === room.you} size={20} />
                        </span>
                      ))}
                    </div>
                  )
                : <span className="pl-1 text-[13px] font-semibold">Nobody went for it</span>}
            </li>
          )
        })}
      </ul>

      {noPick.length > 0 ? <p className="ld-box border-dashed px-2.5 py-2 text-[13px] font-semibold">{`No pick: ${listNames(noPick.map(id => nameOf(room, id, 'You')))}.`}</p> : null}

      <ScoresSoFar room={room} ranking={game.ranking} />

      <ScreenActions>
        <span className="rs-label">{last ? 'Final scores' : game.round + 2 === game.rounds ? 'Last round, double points' : 'Next round'}</span>
        <TimerStrip totalMs={timed(config.roastie.revealMs, room.extraTime, config)} remainingMs={remaining} label={last ? 'seconds to the final scores' : 'seconds to the next round'} />
        {isHost(room) ? <BoxButton onClick={() => sendToRoom({ t: 'host.next' })}>{last ? 'Final scores now' : 'Next round now'}</BoxButton> : null}
      </ScreenActions>
    </>
  )
}
