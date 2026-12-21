import type { ReplayScene } from './from-report'
import { drawReplay } from './broadcast'

/** Draws a scene once at `t` when the pixel font is ready (the scoreboard and banner use it). */
export function paintScene(canvas: HTMLCanvasElement | null, scene: ReplayScene, t: number) {
  const draw = () => {
    const ctx = canvas?.getContext('2d')
    if (ctx)
      drawReplay(ctx, scene.move, t, scene.look)
  }
  draw()
  void document.fonts.ready.then(draw)
}
