import type { DoodleView, RoomView } from '@ld/roomsnug-core'
import type { GalleryItem } from '@/components/drawing/GalleryVote'
import { DEFAULT_CONFIG, timed } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, TimerStrip } from '@ld/ui'
import { ChainPicture } from '@/components/boxlid/ChainPicture'
import { Heading, ScreenActions } from '@/components/boxlid/Screen'
import { GalleryVote } from '@/components/drawing/GalleryVote'
import { ReportButton } from '@/components/drawing/ReportButton'
import { isHost, nameOf, useRemaining } from '@/hooks/use-room'
import { chainArtists } from '@/lib/doodle/strokes'
import { sendToRoom } from '@/lib/room/client'

const config = DEFAULT_CONFIG

/**
 * The gallery tour: each finished chain full width for a few seconds, with where it started and who drew each layer.
 * The host can skip a drawing, which matters with twelve of them.
 */
export function DoodleReveal({ room, game }: { room: RoomView, game: DoodleView }) {
  const remaining = useRemaining(game.deadlineAt)
  const chain = game.chains[game.revealIndex] ?? game.chains.at(-1)
  if (!chain)
    return null
  return (
    <>
      <BoxPanel className="flex flex-col gap-1 px-3.5 py-2.5">
        <Heading label={`Drawing ${game.revealIndex + 1} of ${game.players.length}. Started by ${nameOf(room, chain.starterId)}`} size="sm">{chain.prompt}</Heading>
      </BoxPanel>
      <div className="ld-box ld-box-shadow relative">
        <ChainPicture chain={chain} />
        {chain.hidden ? null : <ReportButton drawing={{ id: chain.id, ownerId: chain.starterId }} />}
      </div>
      <p className="text-sm font-semibold">{`Drawn by ${chainArtists(room, chain)}.`}</p>
      <ScreenActions>
        <span className="rs-label">{game.revealIndex + 1 < game.players.length ? 'Next drawing' : 'The vote'}</span>
        <TimerStrip totalMs={timed(config.doodle.revealMs, room.extraTime, config)} remainingMs={remaining} label="seconds to the next one" />
        {isHost(room) ? <BoxButton size="sm" onClick={() => sendToRoom({ t: 'host.next' })}>{game.revealIndex + 1 < game.players.length ? 'Skip this drawing' : 'Skip to the vote'}</BoxButton> : null}
      </ScreenActions>
    </>
  )
}

/**
 * One award at a time, with a minute to decide. The award moves on when everyone is done, or the time is up. You
 * cannot vote for the drawing you started.
 */
export function DoodleVote({ room, game }: { room: RoomView, game: DoodleView }) {
  const items: GalleryItem[] = game.chains.map(chain => ({
    id: chain.id,
    ownerId: chain.starterId,
    title: chain.prompt,
    picture: <ChainPicture chain={chain} />,
    hidden: chain.hidden,
    byline: `Drawn by ${chainArtists(room, chain)}.`,
  }))
  return (
    <GalleryVote
      room={room}
      players={game.players}
      award={game.awards[game.awardIndex] ?? ''}
      awardLabel={`Award ${game.awardIndex + 1} of ${game.awards.length}`}
      items={items}
      yourVote={game.yourVote}
      done={game.done}
      voteMs={timed(config.doodle.voteMs, room.extraTime, config)}
      deadlineAt={game.deadlineAt}
      ownWord="You started it"
      voteFor={chainId => ({ t: 'doodle.vote', awardIndex: game.awardIndex, chainId })}
      doneMessage={{ t: 'doodle.done', awardIndex: game.awardIndex }}
    />
  )
}
