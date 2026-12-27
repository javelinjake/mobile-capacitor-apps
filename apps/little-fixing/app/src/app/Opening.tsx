import { hideSplashScreen } from '@ld/native'
import { lockOrientation } from '@ld/native/orientation'
import { useLatePiece } from '@ld/pwa/late-piece'
import { useEffect, useLayoutEffect } from 'react'
import { usePrefs } from '@/lib/prefs'
import { FirstScreen } from './FirstScreen'
import { Mishap } from './Mishap'

/**
 * Everything that is not in the first download: the game in one piece, with your village read back.
 *
 * The world comes in a piece of its own with Phaser, and `VillageWindow` asks for it when it draws. Both are already being
 * fetched by then (`later` in vite.config.ts), one after the other. Phaser is not started here: it takes a slow phone a
 * fifth of a second, and the title would wait for it.
 */
async function fetchGame() {
  const { App, openGame } = await import('./the-game')
  await openGame()
  return App
}

/** The first download: a screen that is drawn at once, and the game in its place as soon as it is here. */
export function Opening() {
  const { wayUp, words } = usePrefs()
  const game = useLatePiece(fetchGame)
  const Game = game.piece

  // There is something to see.
  useEffect(() => void hideSplashScreen(), [])

  useEffect(() => {
    void lockOrientation(wayUp)
  }, [wayUp])

  // On the document and not the village, so a question drawn over everything is in the letters you chose as well.
  useLayoutEffect(() => {
    document.body.dataset.words = words
    return () => {
      delete document.body.dataset.words
    }
  }, [words])

  return (
    <Mishap>
      {Game ? <Game /> : <FirstScreen {...game} />}
    </Mishap>
  )
}
