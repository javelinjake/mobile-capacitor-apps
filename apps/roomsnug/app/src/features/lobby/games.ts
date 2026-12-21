import type { GameKind, PackInfo, RoomView } from '@ld/roomsnug-core'
import type { GameGroup } from '@/config/games'
import { packList } from '@ld/roomsnug-content/pack-list'
import { GAME_INFO, GAMES_IN_ORDER, minPlayersOf } from '@/config/games'
import { nameOf } from '@/hooks/use-room'

/** One line of the lobby's game list: a game to pick, or a pack that is still locked. */
export interface GameOption {
  id: string
  title: string
  detail: string
  game: GameKind
  group: GameGroup | 'packs'
  packId?: string
  minPlayers: number
  locked?: PackInfo
}

const GAMES: GameOption[] = GAMES_IN_ORDER.map(kind => ({
  id: kind,
  title: GAME_INFO[kind].title,
  detail: GAME_INFO[kind].detail,
  game: kind,
  group: GAME_INFO[kind].group,
  minPlayers: minPlayersOf(kind),
}))

export const GAME_TITLES: Record<GameKind, string> = Object.fromEntries(GAMES_IN_ORDER.map(kind => [kind, GAME_INFO[kind].title])) as Record<GameKind, string>

export function packTitle(packId: string | undefined): string {
  return packList.find(pack => pack.id === packId)?.title ?? 'Pack'
}

/** The games, then each paid pack: a quiz to pick once someone has unlocked it, a locked row until then. */
export function gameOptions(room: RoomView): GameOption[] {
  const packs = packList.filter(pack => !pack.free).map((pack): GameOption => {
    const buyer = room.unlocks[pack.id]
    return buyer
      ? { id: `quiz:${pack.id}`, title: pack.title, detail: `Quick Quiz. Unlocked by ${nameOf(room, buyer)}`, game: 'quiz', group: 'packs', packId: pack.id, minPlayers: minPlayersOf('quiz') }
      : { id: `locked:${pack.id}`, title: pack.title, detail: 'One buys, the whole room plays', game: 'quiz', group: 'packs', packId: pack.id, minPlayers: minPlayersOf('quiz'), locked: pack }
  })
  return [...GAMES, ...packs]
}
