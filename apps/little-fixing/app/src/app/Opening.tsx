import { hideSplashScreen } from '@ld/native'
import { lockOrientation } from '@ld/native/orientation'
import { useLatePiece } from '@ld/pwa/late-piece'
import { useEffect, useLayoutEffect } from 'react'
import { usePrefs } from '@/lib/prefs'
import { FirstScreen } from './FirstScreen'
import { Mishap } from './Mishap'

/**
 * Everything that is not in the first download: the game in one piece, with your village read back, and the world with
 * Phaser in another.
 *
 * The world is asked for the moment the game's own file is here, before your village is read or anything is drawn. Asked
 * for together they share the signal, and the title waits for all of Phaser: two seconds longer on a slow phone, to have
 * the village a fifth of a second sooner.
 */
async function fetchGame() {
  const { App, openGame } = await import('./the-game')
  // `VillageWindow` asks for this again when it draws, and says so if it never came.
  void import('@/world/world').catch(() => {})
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
