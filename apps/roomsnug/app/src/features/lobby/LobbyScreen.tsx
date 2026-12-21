import type { PackInfo, PlayerView, RoomView } from '@ld/roomsnug-core'
import type { ReactNode } from 'react'
import type { GameOption } from './games'
import { copyText, share } from '@ld/native'
import { fromPrice } from '@ld/roomsnug-content/offers'
import { DEFAULT_CONFIG } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, LetterTiles, Tag, useToast } from '@ld/ui'
import { useState } from 'react'
import { GameIcon } from '@/components/boxlid/GameIcons'
import { LockIcon } from '@/components/boxlid/Icons'
import { PlayerCounter } from '@/components/boxlid/PlayerBits'
import { Screen } from '@/components/boxlid/Screen'
import { APP_NAME } from '@/config/app.config'
import { getFrontendOrigin } from '@/config/env.config'
import { GROUPS } from '@/config/games'
import { isHost, nameOf, useServerNow } from '@/hooks/use-room'
import { sendToRoom } from '@/lib/room/client'
import { startMessage } from '@/lib/room/start'
import { gameOptions } from './games'
import { GameSettingsSheet } from './GameSettingsSheet'
import { PlayerMenu } from './PlayerMenu'
import { RoomScores } from './RoomScores'
import { UnlockSheet } from './UnlockSheet'

const { maxPlayers, minPlayers } = DEFAULT_CONFIG.room
const TILES = ['bg-tile-1', 'bg-primary text-primary-content', 'bg-tile-3', 'bg-tile-2', 'bg-base-100']

function Seat({ room, player, onOpen }: { room: RoomView, player: PlayerView, onOpen: () => void }) {
  const away = player.status === 'away'
  return (
    <li>
      <button
        type="button"
        aria-label={`${player.name}${player.id === room.you ? ', you' : ''}${player.id === room.hostId ? ', host' : ''}${away ? ', away' : ''}. Options`}
        className={`ld-box-focus flex min-h-14 w-full flex-col items-center justify-center gap-0.5 border-2 border-base-content bg-base-100 px-1 py-1 text-center ${away ? 'border-dashed' : ''}`}
        onClick={onOpen}
      >
        <PlayerCounter themeId={room.themeId} player={player} size={26} />
        <span className="max-w-full truncate text-xs font-bold leading-tight">{player.name}</span>
        <span className="flex min-h-3 items-center gap-1 text-[9px] font-bold leading-none">
          {player.id === room.hostId ? <span>HOST</span> : null}
          {away ? <span>AWAY</span> : null}
        </span>
      </button>
    </li>
  )
}

function GameRow({ index, option, canPick, price, onPick }: {
  /** Picks the tile colour, so neighbouring rows differ. */
  index: number
  option: GameOption
  canPick: boolean
  price: string | null
  onPick: () => void
}) {
  const text = (
    <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 py-1.5 pr-2">
      <span className="text-base font-bold">{option.title}</span>
      <span className="text-xs">{option.detail}</span>
    </span>
  )
  if (option.locked) {
    return (
      <button type="button" className="ld-box ld-box-dashed ld-box-press ld-box-focus flex min-h-[50px] w-full items-center gap-3 pr-2.5 text-left" onClick={onPick}>
        <span className="flex w-[46px] shrink-0 items-center justify-center"><LockIcon /></span>
        {text}
        {price ? <Tag tilt={4} className="px-2 py-1 text-sm normal-case">{price}</Tag> : null}
      </button>
    )
  }
  const tile = <span className={`flex w-[46px] shrink-0 items-center justify-center self-stretch border-r-[3px] border-base-content ${TILES[index % TILES.length]}`}><GameIcon kind={option.game} /></span>
  if (!canPick) {
    return (
      <div className="ld-box flex min-h-[50px] items-stretch gap-3">
        {tile}
        {text}
      </div>
    )
  }
  return (
    <button type="button" className="ld-box ld-box-press ld-box-focus relative flex min-h-[50px] w-full items-stretch gap-3 text-left" onClick={onPick}>
      {tile}
      {text}
    </button>
  )
}

function Section({ title, end, children }: { title: string, end?: ReactNode, children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <h2 className="ld-display text-lg">{title}</h2>
        {end}
      </div>
      {children}
    </section>
  )
}

/** The room between games: the code to share, who is in, and the game list. Only the host can start. */
export function LobbyScreen({ room, banner }: { room: RoomView, banner?: ReactNode }) {
  const toast = useToast()
  const host = isHost(room)
  const options = gameOptions(room)
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const [unlocking, setUnlocking] = useState<PackInfo | null>(null)
  const [setting, setSetting] = useState<GameOption | null>(null)
  // Prices "from" an offer that comes and goes by date: the room's clock decides, not this phone's.
  const now = useServerNow(60_000)
  const active = room.players.filter(player => player.status === 'active').length
  const sections = [...GROUPS, { id: 'packs' as const, title: 'Packs' }]
    .map(group => ({ ...group, options: options.filter(option => option.group === group.id) }))
    .filter(group => group.options.length > 0)
  /** Picks a game the room is big enough for, and opens its settings. */
  const surprise = () => {
    const fits = options.filter(option => !option.locked && option.group !== 'packs' && option.minPlayers <= Math.max(active, minPlayers))
    if (fits.length > 0)
      setSetting(fits[Math.floor(Math.random() * fits.length)])
  }
  const shortFor = (option: GameOption) => active < minPlayers
    ? `You need ${minPlayers} players to start.`
    : active < option.minPlayers ? `${option.title} needs ${option.minPlayers} players.` : null

  const shareRoom = async () => {
    const url = `${getFrontendOrigin()}/r/${room.code}`
    const result = await share({ title: APP_NAME, text: `Join my ${APP_NAME} room: ${room.code}`, url })
    if (result === 'unavailable')
      toast.push(await copyText(url) === 'copied' ? 'Link copied.' : `Share the code ${room.code}.`, 'success')
  }

  return (
    <Screen banner={banner} logoSize="md">
      <BoxPanel shadow className="flex flex-col gap-2.5 px-3.5 py-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="rs-label">Room code</span>
          <span className="text-xs">Read it out or share the link</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LetterTiles text={room.code} label="Room code" />
          <BoxButton tone="accent" block={false} className="ml-auto px-3" onClick={() => void shareRoom()}>Share</BoxButton>
        </div>
      </BoxPanel>

      <Section title="Players" end={<span className="text-[13px] font-bold">{`${room.players.length} of ${maxPlayers}`}</span>}>
        <ul className="grid grid-cols-4 gap-1.5">
          {room.players.map(player => <Seat key={player.id} room={room} player={player} onOpen={() => setMenuFor(player.id)} />)}
          {Array.from({ length: Math.max(0, maxPlayers - room.players.length) }, (_, index) => (
            <li key={`free-${index}`} className="flex min-h-14 items-center justify-center border-2 border-dashed border-base-content text-center text-[11px] font-semibold">Free seat</li>
          ))}
        </ul>
      </Section>

      <RoomScores room={room} />

      <Section
        title={host ? 'Pick a game' : 'Games'}
        end={host ? <BoxButton block={false} className="px-3" onClick={surprise}>Surprise me</BoxButton> : null}
      >
        {sections.map(section => (
          <div key={section.id} className="flex flex-col gap-2">
            <h3 className="rs-label mt-1">{section.title}</h3>
            {section.options.map(option => (
              <GameRow
                key={option.id}
                index={options.indexOf(option)}
                option={option}
                canPick={host}
                price={option.locked ? fromPrice(option.locked.id, now) : null}
                onPick={() => option.locked ? setUnlocking(option.locked) : setSetting(option)}
              />
            ))}
          </div>
        ))}
      </Section>

      {room.extraTime ? <p className="text-sm font-semibold">Extra time is on: every timer runs half as long again.</p> : null}

      <div className="mt-auto flex flex-col gap-2">
        {host
          ? <p className="text-center text-sm font-bold">Tap a game to set it up and start.</p>
          : <BoxPanel role="status" className="px-3 py-3 text-center text-[15px] font-bold">{`Waiting for ${nameOf(room, room.hostId, 'you')} to pick a game`}</BoxPanel>}
      </div>

      <GameSettingsSheet
        option={host ? setting : null}
        short={setting ? shortFor(setting) : null}
        onClose={() => setSetting(null)}
        onStart={(chosen) => {
          if (!setting)
            return
          sendToRoom(startMessage(setting.game, chosen, setting.packId))
          setSetting(null)
        }}
      />
      <PlayerMenu room={room} player={room.players.find(player => player.id === menuFor) ?? null} onClose={() => setMenuFor(null)} />
      {unlocking && !room.unlocks[unlocking.id] ? <UnlockSheet room={room} pack={unlocking} onClose={() => setUnlocking(null)} /> : null}
    </Screen>
  )
}
