import type { Session } from '@/game/session'
import * as Phaser from 'phaser'
import { DARK } from './art/paint'
import { VillageScene } from './scene'

export interface WorldOptions {
  host: HTMLElement
  session: Session
  /** Art pixels. The page draws each one as a square of whole device pixels. */
  size: { width: number, height: number }
  /** Reduced motion: nothing bobs, laps or puffs. */
  isCalm: () => boolean
  /** Footprints lead to whatever is next. */
  showsWay: () => boolean
  /** Art pixels kept free under the map for the words along the bottom of a sideways screen. */
  bottomRoom: () => number
  /** Art pixels along the bottom that are behind the words while somebody talks. */
  wordsRoom: () => number
  /** Art pixels to slide the picture left, out from under a page on the right. */
  aside: () => number
  /** The phone took the graphics away (true) or gave them back (false). The game itself carries on either way. */
  onLost: (isLost: boolean) => void
  /** A frame went wrong. Phaser would stop there for good without a word, so the page offers to start the picture again. */
  onTrouble: () => void
}

/** Starts Phaser. The only file the rest of the app loads it through, and only when the village is on screen. */
export function createWorld({ host, session, size, isCalm, showsWay, bottomRoom, wordsRoom, aside, onLost, onTrouble }: WorldOptions) {
  const scene = new VillageScene(session, { isCalm, showsWay, bottomRoom, wordsRoom, aside, onTrouble })
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: host,
    width: size.width,
    height: size.height,
    backgroundColor: DARK,
    pixelArt: true,
    banner: false,
    // One canvas pixel is one art pixel. The page stretches the canvas, so a turn is only a new size.
    scale: { mode: Phaser.Scale.NONE },
    // React takes every touch, so a held button and a tap on the village never fight over a finger.
    input: { mouse: false, touch: false, keyboard: false, gamepad: false },
    audio: { noAudio: true },
    scene,
  })

  let wanted = size
  function fitScreen() {
    if (game.isBooted && (game.scale.width !== wanted.width || game.scale.height !== wanted.height))
      game.scale.resize(wanted.width, wanted.height)
  }
  game.events.once(Phaser.Core.Events.READY, () => {
    // Turned while Phaser was still starting.
    fitScreen()
    game.renderer.on(Phaser.Renderer.Events.LOSE_WEBGL, () => onLost(true))
    game.renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, () => onLost(false))
  })

  return {
    /** The same game, a different window on it: nothing restarts when the phone is turned. */
    resize(next: { width: number, height: number }) {
      wanted = next
      fitScreen()
    },
    /** Which tile is at this art pixel of the screen, or null before the first picture. */
    tileAt: (x: number, y: number) => scene.tileAt(x, y),
    destroy() {
      game.destroy(true)
    },
  }
}

export type World = ReturnType<typeof createWorld>
