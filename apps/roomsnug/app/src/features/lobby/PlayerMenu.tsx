import type { PlayerView, RoomView } from '@ld/roomsnug-core'
import { BottomSheet } from '@ld/mobile-ui'
import { BoxButton, ConfirmDialog, useToast } from '@ld/ui'
import { useState } from 'react'
import { isHost } from '@/hooks/use-room'
import { leaveRoom, sendToRoom } from '@/lib/room/client'

type Step = 'report' | 'block' | 'kick' | 'leave'

/** What you can do about a player: report or block them, and for the host, remove them or hand the room over. */
export function PlayerMenu({ room, player, onClose }: { room: RoomView, player: PlayerView | null, onClose: () => void }) {
  const toast = useToast()
  const [step, setStep] = useState<Step | null>(null)
  if (!player)
    return null
  const self = player.id === room.you
  const host = isHost(room)
  const blocked = room.blocked.includes(player.id)

  const confirm: Record<Step, { title: string, body: string, label: string, run: () => void }> = {
    report: {
      title: `Report ${player.name}?`,
      body: 'Their name is hidden from you straight away, and a person will look at the report.',
      label: 'Report',
      run: () => {
        sendToRoom({ t: 'report', targetPlayerId: player.id })
        toast.push('Reported. Thank you.', 'success')
      },
    },
    block: {
      title: `Block ${player.name}?`,
      body: 'You will not see their name or what they draw for the rest of this room. They are not told.',
      label: 'Block',
      run: () => {
        sendToRoom({ t: 'block', playerId: player.id })
        toast.push('Blocked.', 'success')
      },
    },
    kick: {
      title: `Remove ${player.name}?`,
      body: 'They leave the room now and cannot come back into it.',
      label: 'Remove',
      run: () => sendToRoom({ t: 'host.kick', playerId: player.id }),
    },
    leave: {
      title: 'Leave the room?',
      body: 'You give up your seat and your score.',
      label: 'Leave',
      run: () => void leaveRoom(),
    },
  }
  const asked = step ? confirm[step] : null

  return (
    <>
      <BottomSheet open={!step} title={self ? 'You' : player.name} onClose={onClose}>
        <div className="flex flex-col gap-2.5 pb-1">
          {self
            ? <BoxButton onClick={() => setStep('leave')}>Leave the room</BoxButton>
            : (
                <>
                  <BoxButton onClick={() => setStep('report')}>Report this name</BoxButton>
                  {blocked
                    ? <p className="text-sm font-semibold">You have blocked this player.</p>
                    : <BoxButton onClick={() => setStep('block')}>Block this player</BoxButton>}
                  {host && !room.game && player.status === 'active'
                    ? (
                        <BoxButton
                          onClick={() => {
                            sendToRoom({ t: 'host.transfer', playerId: player.id })
                            onClose()
                          }}
                        >
                          Make host
                        </BoxButton>
                      )
                    : null}
                  {host ? <BoxButton onClick={() => setStep('kick')}>Remove from room</BoxButton> : null}
                </>
              )}
        </div>
      </BottomSheet>
      <ConfirmDialog
        open={Boolean(asked)}
        title={asked?.title ?? ''}
        body={asked?.body ?? ''}
        confirmLabel={asked?.label ?? ''}
        onCancel={() => setStep(null)}
        onConfirm={() => {
          asked?.run()
          setStep(null)
          onClose()
        }}
      />
    </>
  )
}
