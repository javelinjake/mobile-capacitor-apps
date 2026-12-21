import type { GameView, RoomView } from '@ld/roomsnug-core'
import type { ReactNode } from 'react'
import { BoxButton, BoxPanel } from '@ld/ui'
import { useState } from 'react'
import { ScreenActions } from '@/components/boxlid/Screen'
import { isHost, nameOf } from '@/hooks/use-room'
import { sendToRoom } from '@/lib/room/client'
import { loadHostOptions } from '@/lib/room/seat'
import { startMessage } from '@/lib/room/start'

/**
 * The end of any game: the game's own results (its scores, or Doodle Relay's awards), then the host plays again or
 * takes everyone back to the room.
 */
export function ResultsScreen({ room, game, children }: { room: RoomView, game: GameView, children: ReactNode }) {
  // Reading the saved options takes a moment, so a second tap must not send a second start.
  const [starting, setStarting] = useState(false)
  const playAgain = () => {
    if (starting)
      return
    setStarting(true)
    void loadHostOptions()
      .then(options => sendToRoom(startMessage(game.kind, options, game.kind === 'quiz' ? game.packId : undefined)))
      .finally(() => setStarting(false))
  }
  return (
    <>
      {children}
      <ScreenActions>
        {isHost(room)
          ? (
              <>
                <BoxButton tone="ink" size="lg" busy={starting} onClick={playAgain}>
                  Play again
                </BoxButton>
                <BoxButton onClick={() => sendToRoom({ t: 'host.next' })}>Back to room</BoxButton>
              </>
            )
          : <BoxPanel role="status" className="px-3 py-3 text-center text-[15px] font-bold">{`Waiting for ${nameOf(room, room.hostId)} to choose what's next`}</BoxPanel>}
      </ScreenActions>
    </>
  )
}
