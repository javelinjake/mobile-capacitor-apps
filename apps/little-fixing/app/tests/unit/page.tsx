import type { Save } from '@ld/little-fixing-core'
import type { Kept } from '@/game/kept'
import type { AppPage } from '@/game/pages'
import type { Session } from '@/game/session'
import type { Shape } from '@/lib/prefs'
import { village } from '@ld/little-fixing-core'
import { render } from '@testing-library/react'
import { createSession } from '@/game/session'
import { newGame } from '@/game/store'
import { OpenPage } from './open-page'

/** A real game with this much already done in it, and nothing drawn. Nobody is telling you anything. */
export function gameWith(patch: Partial<Save> = {}, here?: Kept['here']): Session {
  const fresh = newGame(7)
  const seen = ['first-morning', ...(patch.seen ?? [])]
  return createSession({ ...fresh, here: here ?? fresh.here, save: { ...fresh.save, ...patch, seen } }, { village, roll: () => 0.5, onFit: () => {} })
}

/** Opens a page in that game, as the app would, and draws it. What you press on it happens to the game. */
export function openPage(page: AppPage, { save, here, shape = 'upright' }: { save?: Partial<Save>, here?: Kept['here'], shape?: Shape } = {}) {
  const session = gameWith(save, here)
  session.open(page)
  return { session, shown: session.getShown, ...render(<OpenPage session={session} shape={shape} />) }
}
