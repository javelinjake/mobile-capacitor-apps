import type { ChainView, DoodleView, RoomView } from '@ld/roomsnug-core'
import type { MessageOf } from '@/hooks/use-room'
import { DrawingPad } from '@ld/game'
import { pens, penWidths } from '@ld/roomsnug-content/themes'
import { DEFAULT_CONFIG, timed } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, TimerStrip } from '@ld/ui'
import { useEffect } from 'react'
import { ProgressFooter } from '@/components/boxlid/PlayerBits'
import { Heading, ScreenActions } from '@/components/boxlid/Screen'
import { PenPicker } from '@/components/drawing/PenPicker'
import { ReportButton } from '@/components/drawing/ReportButton'
import { useOwnStrokes } from '@/components/drawing/use-own-strokes'
import { useCountdownHaptics } from '@/hooks/use-countdown-haptics'
import { nameOf, useRemaining, useRoomSend } from '@/hooks/use-room'
import { chainStrokes, GRID } from '@/lib/doodle/strokes'

const config = DEFAULT_CONFIG

/**
 * One turn of drawing. The pad shows the drawing so far, which cannot be changed, and this player's strokes on top.
 * Done sends them. At the deadline whatever is there is sent, so nobody loses a turn by being slow.
 * Give it a `key` of the chain and turn, so each turn starts clean.
 */
export function DoodleDraw({ room, game, chain }: { room: RoomView, game: DoodleView, chain: ChainView }) {
  const remaining = useRemaining(game.deadlineAt)
  const own = useOwnStrokes(config.doodle)
  const arrived = room.you !== null && game.submitted.includes(room.you)
  const handIn = useRoomSend<MessageOf<'doodle.submit'>>(`${chain.id}:${game.turn}`, () => arrived)
  const timeUp = remaining <= 0
  const handedIn = handIn.waiting !== null || arrived
  const done = handedIn || timeUp
  const first = game.turn === 0
  useCountdownHaptics(remaining, !done)

  const send = () => handIn.send({ t: 'doodle.submit', chainId: chain.id, strokes: own.packed() })

  // Time is up: send what is there. The server allows a moment for it to arrive.
  useEffect(() => {
    if (timeUp && !handedIn)
      send()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- fires once, when the timer reaches zero
  }, [timeUp])

  return (
    <>
      <BoxPanel className="flex flex-col gap-1 px-3.5 py-2.5">
        <Heading label={first ? 'Start the drawing' : `Add to ${nameOf(room, chain.starterId, 'your')}${chain.starterId === room.you ? '' : '\'s'} drawing`} size="sm">{chain.prompt}</Heading>
      </BoxPanel>

      <div className="ld-box ld-box-shadow relative">
        {chain.hidden
          ? <p className="absolute inset-x-0 top-2 px-16 text-center text-xs font-bold">This drawing was reported, so it is hidden. You can still add to it.</p>
          : null}
        <DrawingPad
          base={chain.hidden ? [] : chainStrokes(chain)}
          strokes={own.drawn}
          color={pens[own.pen].color}
          penWidth={penWidths[own.size].size}
          width={GRID.width}
          height={GRID.height}
          disabled={done}
          label={first ? `Your drawing of: ${chain.prompt}` : `The drawing so far of: ${chain.prompt}. Add to it.`}
          onChange={own.add}
        />
        {!first && !chain.hidden ? <ReportButton drawing={{ id: chain.id, ownerId: chain.starterId }} /> : null}
      </div>

      {done
        ? (
            <ScreenActions>
              <TimerStrip totalMs={timed(config.doodle.turnMs, room.extraTime, config)} remainingMs={remaining} />
              <ProgressFooter room={room} players={game.players} done={room.you ? [...new Set([...game.submitted, room.you])] : game.submitted} verb="finished. Waiting for the others" />
            </ScreenActions>
          )
        : (
            <>
              <PenPicker pen={own.pen} size={own.size} canUndo={own.mine.length > 0} onPen={own.setPen} onSize={own.setSize} onUndo={own.undo} />
              <ScreenActions>
                <TimerStrip totalMs={timed(config.doodle.turnMs, room.extraTime, config)} remainingMs={remaining} />
                <BoxButton tone="ink" size="lg" onClick={send}>Done</BoxButton>
              </ScreenActions>
            </>
          )}
    </>
  )
}

/**
 * The two seconds before each turn: what you are about to draw, big, on its own. Everyone's pad opens together after
 * it, so the eight seconds start level.
 */
export function DoodlePrompt({ room, game, chain }: { room: RoomView, game: DoodleView, chain: ChainView }) {
  const remaining = useRemaining(game.deadlineAt, 100)
  const first = game.turn === 0
  const owner = chain.starterId === room.you ? 'your own' : `${nameOf(room, chain.starterId)}'s`
  return (
    <BoxPanel shadow className="my-auto flex flex-col items-center gap-3 px-5 py-8 text-center" role="status">
      <span className="rs-label">{first ? 'You are drawing' : `Add to ${owner} drawing`}</span>
      <h1 className="ld-display break-words text-[40px] leading-[1.1]">{chain.prompt}</h1>
      <span className="ld-display ld-tabular text-[28px]" aria-hidden="true">{Math.max(1, Math.ceil(remaining / 1000))}</span>
    </BoxPanel>
  )
}
