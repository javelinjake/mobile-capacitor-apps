import type { GameView, RoomView } from '@ld/roomsnug-core'
import { useAppState, useKeepAwake } from '@ld/native/react'
import { DEFAULT_CONFIG, isRoomCode, normaliseCode } from '@ld/roomsnug-core'
import { useToast } from '@ld/ui'
import { useEffect } from 'react'
import { useParams } from 'react-router'
import { Covered, Screen } from '@/components/boxlid/Screen'
import { GAME_INFO, isKnownGame } from '@/config/games'
import { JoinScreen } from '@/features/join/JoinScreen'
import { packTitle } from '@/features/lobby/games'
import { LobbyScreen } from '@/features/lobby/LobbyScreen'
import { ResultsScreen } from '@/features/results/ResultsScreen'
import { IntroCard } from '@/features/room/IntroCard'
import { GameMenu, GoneScreen, LoadingScreen, PausedCard, ReconnectingBanner, UpdateCard, WaitingCard } from '@/features/room/StatusScreens'
import { isPlaying, nameOf } from '@/hooks/use-room'
import { closeRoom, enterRoom, wakeRoom } from '@/lib/room/client'
import { applyTheme, themeFor } from '@/lib/theme/apply-theme'
import { useRoomStore } from '@/stores/room.store'
import { screensOf } from './room/game-screens'

/** The words in the chip at the top of a game screen. Also read out when they change. */
function chipOf(game: GameView): string {
  if (!isKnownGame(game.kind))
    return 'Update'
  if (game.phase === 'results')
    return GAME_INFO[game.kind].resultsChip
  if (game.phase === 'intro')
    return GAME_INFO[game.kind].title
  return screensOf(game).chip(game)
}

function GameBody({ room, game }: { room: RoomView, game: GameView }) {
  // A newer room server can run a game this build has never heard of.
  if (!isKnownGame(game.kind))
    return <UpdateCard />
  const screens = screensOf(game)
  const paused = room.status === 'paused'
  if (game.phase === 'results')
    return paused ? <PausedCard room={room} /> : <ResultsScreen room={room} game={game}><screens.Results room={room} game={game} /></ResultsScreen>
  if (!isPlaying(room, game) && room.you !== null)
    return paused ? <PausedCard room={room} /> : <WaitingCard room={room} gameTitle={GAME_INFO[game.kind].title} />
  // A pause covers the game without closing it: strokes not yet sent, a piece being placed and a slider stay as they
  // were. The screen's clock stands still meanwhile (`useServerNow`), so nothing under the card runs out.
  return (
    <>
      {paused ? <PausedCard room={room} /> : null}
      <Covered covered={paused}>
        {game.phase === 'intro' ? <IntroCard room={room} game={game} /> : <screens.Play room={room} game={game} />}
      </Covered>
    </>
  )
}

/** Passing messages from the room: what the server refused, and news such as an unlocked pack or a new host. */
function useRoomMessages(room: RoomView | null) {
  const toast = useToast()
  const problem = useRoomStore(state => state.problem)
  const notice = room?.notice ?? null

  useEffect(() => {
    if (problem)
      toast.push(problem.message, 'error')
  }, [problem, toast])

  useEffect(() => {
    if (!notice || !room)
      return
    const who = nameOf(room, notice.playerId, 'You')
    if (notice.kind === 'unlock')
      toast.push(`${who} unlocked ${(notice.packs ?? 1) > 1 ? 'every pack' : `the ${packTitle(notice.packId)}`} for the room`, 'success')
    else if (notice.kind === 'host')
      toast.push(notice.playerId === room.you ? 'You are now the host' : `${who} is now the host`, 'info')
    else
      toast.push('The host removed a player', 'info')
  // eslint-disable-next-line react-hooks/exhaustive-deps -- one message per notice, not per room update
  }, [notice?.id])
}

export function RoomPage() {
  const params = useParams()
  const code = normaliseCode(params.code ?? '', DEFAULT_CONFIG)
  const valid = isRoomCode(code, DEFAULT_CONFIG)
  const { phase, gone, summary, room, joinProblem } = useRoomStore()
  const { onResume } = useAppState()
  const themeId = room?.themeId ?? summary?.themeId ?? null

  useEffect(() => {
    if (!valid)
      return
    void enterRoom(code)
    return closeRoom
  }, [code, valid])

  // Every phone in a room shows the room's theme.
  useEffect(() => applyTheme(themeFor(themeId)), [themeId])

  // A phone that sleeps mid-game drops its line. Keep the screen on while a game runs, and check the line on waking.
  useKeepAwake(Boolean(room?.game))
  useEffect(() => onResume(wakeRoom), [onResume])
  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && wakeRoom()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  useRoomMessages(room)

  if (!valid)
    return <GoneScreen reason="no-room" />
  if (phase === 'gone' && gone)
    return <GoneScreen reason={gone} />
  if (room && (phase === 'in' || phase === 'reconnecting')) {
    const banner = phase === 'reconnecting' ? <ReconnectingBanner /> : null
    const game = room.game
    if (!game)
      return <LobbyScreen room={room} banner={banner} />
    const chip = room.status === 'paused' ? 'Paused' : chipOf(game)
    return (
      <Screen chip={chip} actions={<GameMenu room={room} />} banner={banner}>
        <p className="sr-only" aria-live="polite">{chip}</p>
        <GameBody room={room} game={game} />
      </Screen>
    )
  }
  if (summary && (phase === 'join' || (phase === 'connecting' && joinProblem === null && !room)))
    return <JoinScreen summary={summary} problem={joinProblem} joining={phase === 'connecting'} />
  return <LoadingScreen label="Finding the room" />
}
