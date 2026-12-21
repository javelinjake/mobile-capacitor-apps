import type { ReactNode } from 'react'
import { DEFAULT_CONFIG } from '@ld/roomsnug-core'
import { APP_NAME } from '@/config/app.config'
import { GAME_INFO, GAMES_IN_ORDER, minPlayersOf } from '@/config/games'
import { durationWords } from '@/lib/words'

const { room, codes } = DEFAULT_CONFIG

/**
 * The words of the three information pages. Draft copy: the rules and the privacy notice need a person (and for
 * privacy, legal advice) to check them before launch.
 */
export interface InfoSection {
  heading: string
  body: ReactNode
}

export const HOW_IT_WORKS: InfoSection[] = [
  { heading: 'One room, everyone on their own phone', body: `One person starts a room and gets a ${codes.length}-letter code. Everyone else types the code, or taps the link, and picks a name, a picture and a colour. Up to ${room.maxPlayers} can play. Nobody needs an account.` },
  { heading: `${GAMES_IN_ORDER.length} games`, body: (
    <ul className="flex list-disc flex-col gap-1.5 pl-5">
      {GAMES_IN_ORDER.map(kind => <li key={kind}>{`${GAME_INFO[kind].title}: ${GAME_INFO[kind].detail}${/[.?!]$/.test(GAME_INFO[kind].detail) ? '' : '.'} ${minPlayersOf(kind)} or more players.`}</li>)}
    </ul>
  ) },
  { heading: 'If your phone drops out', body: `Your seat and your score are kept. Open the room again and you are back in. If the host is away for ${durationWords(room.hostPromoteAfterMs)}, someone else becomes the host.` },
  { heading: 'Extra packs', body: 'The starter games are free. If one person buys a pack, the whole room plays it for as long as that room lasts.' },
  { heading: 'More time', body: 'The host can switch on Extra time in the room, which makes every timer half as long again.' },
]

export const ROOM_RULES: InfoSection[] = [
  { heading: 'Who can play', body: `${APP_NAME} is for adults. You must be 18 or over to join a room.` },
  { heading: 'Be kind', body: 'Keep names and drawings friendly. Nothing hateful, sexual, threatening or meant to upset someone.' },
  { heading: 'Names and drawings', body: 'Do not use someone else\'s real name without asking, and do not draw or write private details about anyone.' },
  { heading: 'If something is wrong', body: 'Tap a player or a drawing to report it or to block that player. A reported drawing is hidden from you at once. The host can remove a player from the room.' },
  { heading: 'What happens next', body: 'We look at reports. A device that breaks these rules can be banned from every room.' },
]

export const PRIVACY: InfoSection[] = [
  { heading: 'What we keep while you play', body: `The name and counter you pick, your answers and your drawings. They live in the room and are deleted when the room ends: ${durationWords(room.idleEndMs)} after it goes quiet, or ${durationWords(room.maxLifeMs)} after it started at the latest.` },
  { heading: 'What stays on your phone', body: 'A random id for this device, the name you last used, and your seat in a room so you can get back in. In Hold My Tea, how your phone tilts never leaves it: only your tea level is sent. Get in the Picture never uses your camera; photos are taken with your own camera app and stay there.' },
  { heading: 'What we keep longer', body: 'If you report something, we keep the report and what was reported so a person can look at it. If a device is banned, we keep a scrambled form of its random id. If you buy a pack, we keep your email address and what you bought.' },
  { heading: 'What we do not do', body: 'No advertising, no tracking across other apps or sites, and no selling of data.' },
  { heading: 'Your choices', body: 'You can leave a room at any time. To ask what we hold about you, or to have it deleted, contact us.' },
]
