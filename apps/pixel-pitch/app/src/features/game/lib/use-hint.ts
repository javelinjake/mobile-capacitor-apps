import type { Hint } from './hints'
import { useMemo } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { useHintSettings } from '@/hooks/use-hint-settings'
import { useClub, useGameConfig } from '../queries/use-game'
import { useFollowedHint } from './followed-hint'
import { currentHint, hintTargets } from './hints'
import { useServerMinute } from './server-clock'

/**
 * The hint now, and the elements to press for it from this screen, best first. Nothing while hints are off or the
 * club is not loaded.
 */
export function useHint(): { hint: Hint | null, targets: readonly string[] } {
  const { data: game } = useClub()
  const config = useGameConfig()
  const now = useServerMinute(game)
  const saved = useHintSettings()
  const { pathname } = useLocation()
  const [search] = useSearchParams()
  const tapped = useMemo(() => new Set(saved.tapped), [saved.tapped])
  const followed = useFollowedHint(store => store.followed)
  return useMemo(() => {
    if (!game || saved.off)
      return { hint: null, targets: [] }
    const hint = currentHint({ game, config, now, tapped, followed })
    return { hint, targets: hint ? hintTargets(hint, pathname, search) : [] }
  }, [game, config, now, tapped, followed, saved.off, pathname, search])
}
