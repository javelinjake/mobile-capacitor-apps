import type { PlayerView, RoomView } from '@ld/roomsnug-core'
import type { ReactNode } from 'react'
import { BoxPanel, IconCounter, Token } from '@ld/ui'
import { counterLook } from '@/lib/theme/counters'

/**
 * Who has done the thing (answered, voted, drawn): a line of words and one dot per player. Filled is done, an outline
 * is still to come, dashed is away. The words say the same as the dots, so the dots are decoration.
 */
export function ProgressFooter({ room, players, done, verb, className = '' }: {
  room: RoomView
  players: string[]
  done: string[]
  /** "answered", "voted", "finished". */
  verb: string
  className?: string
}) {
  const seated = players.map(id => room.players.find(player => player.id === id)).filter((player): player is PlayerView => Boolean(player))
  const away = seated.filter(player => player.status === 'away' && !done.includes(player.id))
  return (
    <BoxPanel className={`flex items-center gap-1.5 px-3 py-2.5 ${className}`}>
      <span className="mr-auto flex flex-col gap-0.5" role="status">
        <span className="text-sm font-bold">{`${seated.filter(player => done.includes(player.id)).length} of ${seated.length} ${verb}`}</span>
        {away.length > 0 ? <span className="text-xs font-semibold">{`${away.map(player => player.name).join(', ')} ${away.length === 1 ? 'is' : 'are'} away`}</span> : null}
      </span>
      {seated.map(player => (
        <Token key={player.id} color="var(--color-base-content)" hollow={!done.includes(player.id)} dashed={player.status === 'away' && !done.includes(player.id)} />
      ))}
    </BoxPanel>
  )
}

/** A player's counter (picture on a colour) in the room's theme. The name is always written beside it. */
export function PlayerCounter({ themeId, player, size = 28 }: { themeId: string, player: PlayerView | undefined, size?: number }) {
  const look = counterLook(themeId, player?.counter ?? 0, player?.color ?? 0)
  return <IconCounter icon={look.icon} color={look.color} size={size} dashed={player?.status === 'away'} />
}

/** A player's counter and name on one line. */
export function PlayerName({ room, player, you = false, size = 24, children }: { room: RoomView, player: PlayerView | undefined, you?: boolean, size?: number, children?: ReactNode }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <PlayerCounter themeId={room.themeId} player={player} size={size} />
      <span className="min-w-0 break-words font-bold">{player ? `${player.name}${you ? ' (you)' : ''}` : 'Someone'}</span>
      {children}
    </span>
  )
}
