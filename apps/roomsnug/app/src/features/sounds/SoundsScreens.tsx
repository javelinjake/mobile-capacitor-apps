import type { RoomView, SoundsView } from '@ld/roomsnug-core'
import type { MessageOf } from '@/hooks/use-room'
import { DEFAULT_CONFIG, timed } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, TimerStrip } from '@ld/ui'
import { CrossIcon, TickIcon } from '@/components/boxlid/Icons'
import { PlayerName, ProgressFooter } from '@/components/boxlid/PlayerBits'
import { ScoresSoFar } from '@/components/boxlid/ScoreTable'
import { ScreenActions } from '@/components/boxlid/Screen'
import { useCountdownHaptics } from '@/hooks/use-countdown-haptics'
import { isHost, listNames, nameOf, playerOf, useRemaining, useRoomSend } from '@/hooks/use-room'
import { sendToRoom } from '@/lib/room/client'

const config = DEFAULT_CONFIG

const othersLine = (matches: number) => matches === 1 ? 'One other person has the same sound.' : `${matches} other people have the same sound.`

/** Your sound, in secret. Big while you read it; small during the noise, so you can check it. */
function SoundCard({ game, small = false }: { game: SoundsView, small?: boolean }) {
  return (
    <BoxPanel shadow className={`flex flex-col items-start gap-1 ${small ? 'px-3 py-2' : 'px-4 py-4'}`}>
      <span className="rs-label">{`Your sound · ${game.family?.title ?? ''}`}</span>
      <span className={`ld-display max-w-full leading-[1.05] [overflow-wrap:anywhere] ${small ? 'text-[26px]' : 'ld-pop text-[36px]'}`}>{game.yourSound?.name}</span>
      {small ? null : <p className="text-sm font-semibold">{othersLine(game.matches)}</p>}
    </BoxPanel>
  )
}

/** Read your sound without anyone seeing. Everyone starts making it at once when the time is up. */
export function SoundsLook({ room, game }: { room: RoomView, game: SoundsView }) {
  const remaining = useRemaining(game.deadlineAt)
  useCountdownHaptics(remaining, game.yourSound !== null)
  if (!game.yourSound) {
    return (
      <BoxPanel shadow className="flex flex-col items-start gap-1.5 px-4 py-3.5">
        <span className="rs-label">{`Round ${game.round + 1} of ${game.rounds}`}</span>
        <h1 className="ld-display text-[36px] leading-none">{game.family?.title ?? 'Sounds'}</h1>
        <p className="text-sm font-semibold">Everyone is reading their sound. Brace yourself.</p>
      </BoxPanel>
    )
  }
  return (
    <>
      <span className="rs-label">{`Round ${game.round + 1} of ${game.rounds}: keep it to yourself`}</span>
      <SoundCard game={game} />
      <p className="text-sm font-semibold">On Go, everyone makes their sound at once. Find who is making yours.</p>
      <TimerStrip totalMs={timed(config.sounds.lookMs, room.extraTime, config)} remainingMs={remaining} label="seconds to Go" />
    </>
  )
}

const sameIds = (a: string[], b: string[]) => a.length === b.length && a.every(id => b.includes(id))

/**
 * Everyone makes their noise at once and taps who they think shares their sound. A pick can be changed until the time
 * is up. Tapping a new name when you already have enough swaps out the oldest one.
 */
export function SoundsPerform({ room, game }: { room: RoomView, game: SoundsView }) {
  const remaining = useRemaining(game.deadlineAt)
  const you = room.you
  const playing = game.yourSound !== null && you !== null
  // Shown at once on a tap, before the server confirms, and kept through a dropped line. Keyed to the round.
  const picking = useRoomSend<MessageOf<'sounds.pick'>>(game.round, message => sameIds(message.playerIds, game.yourPicks))
  const picks = picking.waiting?.playerIds ?? game.yourPicks
  const full = picks.length >= game.matches
  useCountdownHaptics(remaining, playing && !full)
  const decided = full && you ? [...new Set([...game.decided, you])] : game.decided

  const toggle = (id: string) => {
    const next = picks.includes(id) ? picks.filter(pick => pick !== id) : [...(full ? picks.slice(1) : picks), id]
    picking.send({ t: 'sounds.pick', round: game.round, playerIds: next })
  }

  return (
    <>
      <h1 className="ld-display ld-pop text-[40px] leading-none">Go! Make the noise</h1>
      {playing ? <SoundCard game={game} small /> : <p className="text-sm font-semibold">You're watching this one. Enjoy the noise.</p>}
      <TimerStrip totalMs={timed(config.sounds.performMs, room.extraTime, config)} remainingMs={remaining} />
      {playing
        ? (
            <>
              <span className="rs-label">{game.matches === 1 ? 'Who has your sound? Pick one' : `Who has your sound? Pick ${game.matches}`}</span>
              <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Who has your sound">
                {game.players.filter(id => id !== you).map((id) => {
                  const chosen = picks.includes(id)
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={chosen}
                      className={`ld-box-press ld-box-focus flex min-h-14 items-center gap-2 border-[3px] border-base-content px-2 py-1.5 text-left ${chosen ? 'ld-box-shadow bg-tile-2' : 'bg-base-100'}`}
                      onClick={() => toggle(id)}
                    >
                      <PlayerName room={room} player={playerOf(room, id)} size={22} />
                      {chosen ? <span className="ml-auto shrink-0"><TickIcon size={22} /></span> : null}
                    </button>
                  )
                })}
              </div>
              <p className="text-[13px] font-semibold">{`+${config.sounds.rightPoints} for each right name, −${config.sounds.wrongPoints} for each wrong one. Not sure? Leave it blank.`}</p>
            </>
          )
        : null}
      <ProgressFooter room={room} players={game.players} done={decided} verb="picked" className="mt-auto" />
    </>
  )
}

/** Your round in a line: who you found, who you got wrong. */
function yourLine(room: RoomView, game: SoundsView): { title: string, detail: string } {
  const you = room.you
  const reveal = game.reveal
  const group = reveal?.groups.find(item => you && item.players.includes(you))
  if (!reveal || !you || !group)
    return { title: game.family?.title ?? 'Sounds', detail: 'Here is who was making what.' }
  const mates = group.players.filter(id => id !== you)
  const picks = reveal.picks[you] ?? []
  const right = picks.filter(id => mates.includes(id)).length
  const gained = reveal.gained[you] ?? 0
  const points = `${gained > 0 ? '+' : ''}${gained}`
  if (picks.length === 0)
    return { title: 'No guess', detail: `It was ${listNames(mates.map(id => nameOf(room, id)))}. 0` }
  if (right === mates.length && right === picks.length)
    return { title: 'Found them!', detail: `${listNames(mates.map(id => nameOf(room, id)))} had ${group.sound.name.toLowerCase()} too. ${points}` }
  if (right === 0)
    return { title: 'Wrong noise', detail: `It was ${listNames(mates.map(id => nameOf(room, id)))}. ${points}` }
  return { title: 'Half right', detail: `It was ${listNames(mates.map(id => nameOf(room, id)))}. ${points}` }
}

/** Every sound with who was making it, and whether each of them found the others. */
export function SoundsReveal({ room, game }: { room: RoomView, game: SoundsView }) {
  const remaining = useRemaining(game.deadlineAt)
  const reveal = game.reveal
  if (!reveal)
    return null
  const line = yourLine(room, game)
  const last = game.round + 1 >= game.rounds

  return (
    <>
      <BoxPanel shadow role="status" className="flex flex-col items-start gap-1 px-4 py-3">
        <span className="rs-label">{`Round ${game.round + 1} of ${game.rounds}: ${game.family?.title ?? ''}`}</span>
        <h1 className="ld-display ld-pop text-[36px] leading-none">{line.title}</h1>
        <p className="text-sm font-semibold">{line.detail}</p>
      </BoxPanel>

      <ul className="flex flex-col gap-1.5" aria-label="Who was making what">
        {reveal.groups.map((group, index) => {
          const yours = room.you !== null && group.players.includes(room.you)
          return (
            <li key={group.sound.id} className={`ld-pop flex flex-col gap-1 border-[3px] border-base-content px-2.5 py-2 ${yours ? 'bg-tile-1' : 'bg-base-100'}`} style={{ '--ld-delay': `${index * 120}ms` } as React.CSSProperties}>
              <span className="text-[17px] font-bold">{group.sound.name}</span>
              {group.players.map((id) => {
                const mates = group.players.filter(other => other !== id)
                const picks = reveal.picks[id] ?? []
                const right = picks.filter(pick => mates.includes(pick)).length
                const gained = reveal.gained[id] ?? 0
                return (
                  <div key={id} className="flex items-center gap-2 text-sm">
                    <PlayerName room={room} player={playerOf(room, id)} you={id === room.you} size={20} />
                    <span className="ml-auto flex shrink-0 items-center gap-1 text-[13px] font-semibold">
                      {picks.length === 0
                        ? 'No guess'
                        : (
                            <>
                              <span className="sr-only">{`${right} right, ${picks.length - right} wrong:`}</span>
                              {right > 0 ? <TickIcon size={16} /> : null}
                              {picks.length > right ? <CrossIcon size={16} /> : null}
                              <span className="ld-tabular">{`${gained > 0 ? '+' : ''}${gained}`}</span>
                            </>
                          )}
                    </span>
                  </div>
                )
              })}
            </li>
          )
        })}
      </ul>

      <ScoresSoFar room={room} ranking={game.ranking} />

      <ScreenActions>
        <span className="rs-label">{last ? 'Final scores' : 'Next round'}</span>
        <TimerStrip totalMs={timed(config.sounds.revealMs, room.extraTime, config)} remainingMs={remaining} label={last ? 'seconds to the final scores' : 'seconds to the next round'} />
        {isHost(room) ? <BoxButton onClick={() => sendToRoom({ t: 'host.next' })}>{last ? 'Final scores now' : 'Next round now'}</BoxButton> : null}
      </ScreenActions>
    </>
  )
}
