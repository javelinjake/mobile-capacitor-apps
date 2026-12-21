import type { RoomView } from '@ld/roomsnug-core'
import type { GoneReason } from '@/stores/room.store'
import { BottomSheet, ConfirmPanel, SettingsGroup, SwitchRow } from '@ld/mobile-ui'
import { DEFAULT_CONFIG } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel } from '@ld/ui'
import { useState } from 'react'
import { Link } from 'react-router'
import { Heading, Screen, ScreenActions } from '@/components/boxlid/Screen'
import { isHost, listNames, nameOf } from '@/hooks/use-room'
import { haptics } from '@/lib/feedback/haptics'
import { leaveRoom, sendToRoom } from '@/lib/room/client'
import { durationWords } from '@/lib/words'

const GONE: Record<GoneReason, { title: string, body: string }> = {
  'no-room': { title: 'No room with that code', body: 'It may have ended, or the code may be wrong. Check the letters with the host.' },
  'slow-down': { title: 'Too many tries', body: 'Wait a minute, then try again.' },
  'offline': { title: 'Could not reach the server', body: 'Check your connection and try again.' },
  'kicked': { title: 'You were removed', body: 'The host removed you from this room. You cannot go back into it.' },
  'ended': { title: 'This room has ended', body: `Rooms close after ${durationWords(DEFAULT_CONFIG.room.idleEndMs)} of quiet. Start a new one to keep playing.` },
  'left': { title: 'You left the room', body: 'Your seat is free for someone else.' },
}

/** Not in a room any more: why, and the way back. */
export function GoneScreen({ reason }: { reason: GoneReason }) {
  return (
    <Screen>
      <BoxPanel shadow role="alert" className="flex flex-col gap-2 p-4">
        <Heading size="lg">{GONE[reason].title}</Heading>
        <p className="text-[15px]">{GONE[reason].body}</p>
      </BoxPanel>
      <ScreenActions>
        <Link to="/" className="btn btn-neutral ld-display ld-box-shadow ld-box-press h-auto min-h-[54px] rounded-none text-xl [--ld-box-shadow-color:var(--color-primary)]">
          Back to the start
        </Link>
      </ScreenActions>
    </Screen>
  )
}

export function LoadingScreen({ label }: { label: string }) {
  return (
    <Screen>
      <BoxPanel role="status" className="px-4 py-3.5 text-[17px] font-bold">{label}</BoxPanel>
    </Screen>
  )
}

/** Shown across the top while the line to the room is down. The game is still drawn underneath, as it last was. */
export function ReconnectingBanner() {
  return (
    <p role="status" className="shrink-0 bg-neutral px-5 py-2 text-center text-sm font-bold text-neutral-content" style={{ paddingTop: 'calc(0.5rem + var(--safe-top))' }}>
      Reconnecting. Your seat is safe.
    </p>
  )
}

/** A game is paused: by the host, or because fewer than two players are here. */
export function PausedCard({ room }: { room: RoomView }) {
  const auto = room.pausedBy === 'auto'
  return (
    <>
      <BoxPanel shadow role="status" className="flex flex-col gap-2 p-4">
        <Heading label="Game" size="xl">Paused</Heading>
        <p className="text-[15px] font-semibold">
          {auto ? 'Waiting for a second player to come back. The game carries on when they do.' : `${nameOf(room, room.hostId, 'You')} paused the game. The timer starts again when it resumes.`}
        </p>
      </BoxPanel>
      {isHost(room) && !auto
        ? <ScreenActions><BoxButton tone="ink" size="lg" onClick={() => sendToRoom({ t: 'host.resume' })}>Resume</BoxButton></ScreenActions>
        : null}
    </>
  )
}

/** Someone who arrived while a game was running. They are seated and play from the next lobby. */
export function WaitingCard({ room, gameTitle }: { room: RoomView, gameTitle: string }) {
  const playing = room.players.filter(player => !player.waiting).map(player => player.name)
  return (
    <BoxPanel shadow role="status" className="flex flex-col gap-2 p-4">
      <Heading label="You're in" size="lg">A game is on</Heading>
      <p className="text-[15px] font-semibold">{`${listNames(playing)} ${playing.length === 1 ? 'is' : 'are'} playing ${gameTitle}. You'll be dealt in when they are back in the room.`}</p>
    </BoxPanel>
  )
}

/** The room is playing a game this build does not have: a newer one has been released since this was installed. */
export function UpdateCard() {
  return (
    <BoxPanel shadow role="status" className="flex flex-col gap-2 p-4">
      <Heading label="New game" size="lg">Update to play</Heading>
      <p className="text-[15px] font-semibold">The room is playing a game this version of the app does not have yet. Update the app to join in. You keep your seat, and you are back in for the next game.</p>
    </BoxPanel>
  )
}

type Ask = 'end' | 'leave'

const ASK: Record<Ask, { title: string, body: string, label: string, tone: 'error' | 'warning' }> = {
  end: { title: 'End this game?', body: 'Everyone goes back to the room. The scores are not kept.', label: 'Yes, end the game', tone: 'error' },
  leave: { title: 'Leave the room?', body: 'You give up your seat and your score.', label: 'Yes, leave the room', tone: 'warning' },
}

/**
 * The menu on every game screen: pause (grey) and end (red) for the host, leave (yellow) for anyone, and the
 * Vibration switch. Ending or leaving asks "Are you sure?" in the same sheet, so the answers stay under the thumb.
 */
export function GameMenu({ room }: { room: RoomView }) {
  const [open, setOpen] = useState(false)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [vibration, setVibration] = haptics.useSetting()
  const host = isHost(room)
  const running = room.status === 'playing' && room.game?.phase !== 'results'
  const close = () => {
    setOpen(false)
    setAsk(null)
  }
  const asked = ask ? ASK[ask] : null
  return (
    <>
      <button type="button" className="ld-box ld-box-press ld-box-focus min-h-11 px-2 text-[13px] font-bold" onClick={() => setOpen(true)}>Menu</button>
      <BottomSheet open={open} title="Menu" onClose={close}>
        {asked
          ? (
              <ConfirmPanel
                title={asked.title}
                body={asked.body}
                confirmLabel={asked.label}
                tone={asked.tone}
                onCancel={() => setAsk(null)}
                onConfirm={() => {
                  if (ask === 'end')
                    sendToRoom({ t: 'host.end' })
                  else
                    void leaveRoom()
                  close()
                }}
              />
            )
          : (
              <div className="flex flex-col gap-2.5 pb-1">
                {host && running
                  ? (
                      <button
                        type="button"
                        className="btn min-h-12 border-base-content bg-base-content/15 text-base-content"
                        onClick={() => {
                          sendToRoom({ t: 'host.pause' })
                          close()
                        }}
                      >
                        Pause the game
                      </button>
                    )
                  : null}
                {host ? <button type="button" className="btn btn-primary min-h-12" onClick={() => setAsk('end')}>End this game</button> : null}
                <button type="button" className="btn btn-warning min-h-12" onClick={() => setAsk('leave')}>Leave the room</button>
                <SettingsGroup label="Feel">
                  <SwitchRow label="Vibration" description="A tick on every press" checked={vibration} onChange={setVibration} />
                </SettingsGroup>
              </div>
            )}
      </BottomSheet>
    </>
  )
}
