import type { GameConfig, GameResponse } from '@ld/pixel-pitch-core'
import { allComersWeek, cupView, nextCupDayStart, tiesToday } from '@ld/pixel-pitch-core'
import { useQuery } from '@tanstack/react-query'
import { gameApi } from '../api/game-api'
import { gameKeys } from '../queries/game.keys'

/** One cup's tie: ready to play now, or back at `at` (the next cup day, UK midnight). */
export type CupTieState = { ready: true, left: number } | { ready: false, at: number }

export interface CupTies {
  /** The level cup (one tie a day), while the club is still in it. */
  level: CupTieState | null
  /** The All-Comers Cup (a few ties a day), while this week's run goes on. */
  allComers: CupTieState | null
  /** Ties that can be played now, for a badge. */
  ready: number
}

type AllComersData = Awaited<ReturnType<typeof gameApi.readAllComers>> | undefined

/** Where each cup stands for its next tie. Pure, so the badge, the home list and the cup screens agree. */
export function cupTies(game: GameResponse, allComers: AllComersData, now: number, config: GameConfig): CupTies {
  const { state } = game.club
  const view = cupView(state, now, config)
  const back = nextCupDayStart(now, config)
  const level: CupTieState | null = view.today
    ? { ready: true, left: 1 }
    : view.run?.status === 'playing' ? { ready: false, at: back } : null

  let all: CupTieState | null = null
  const run = allComers?.run ?? null
  const { wins, losses, tiesPerDay } = config.cups.allComers
  if (run && state.allComers?.week === allComers?.week && run.wins < wins && run.losses < losses) {
    const left = tiesPerDay - tiesToday(run, now, config)
    all = left > 0 ? { ready: true, left } : { ready: false, at: back }
  }

  return { level, allComers: all, ready: (level?.ready ? 1 : 0) + (all?.ready ? all.left : 0) }
}

/**
 * `cupTies` with the All-Comers run read from the server, only while the club is in this week's cup (the same query
 * the cup screens use, so it is shared and cached).
 */
export function useCupTies(game: GameResponse | null | undefined, now: number, config: GameConfig): CupTies | null {
  const entered = game != null && game.club.state.allComers?.week === allComersWeek(now, config)
  const view = useQuery({ queryKey: gameKeys.allComers(), queryFn: gameApi.readAllComers, staleTime: 30_000, enabled: entered })
  return game ? cupTies(game, entered ? view.data : undefined, now, config) : null
}

/** "00:00", the moment in the phone's own time. */
export const clockTime = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
