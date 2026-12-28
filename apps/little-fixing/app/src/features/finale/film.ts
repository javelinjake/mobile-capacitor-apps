import type { FinaleLine, Save } from '@ld/little-fixing-core'
import type { VillageFinale } from './types'
import type { Film } from '@/components/Film'
import { picture } from '@/world/art/paint'

/** From one picture to the next. */
const FADE_SECONDS = 0.5

/** A village’s last scene as a film: a line at a time, and each new picture coming up through the last one. */
export function finaleFilm({ setUp }: VillageFinale, lines: readonly FinaleLine[], save: Save) {
  return (canvas: HTMLCanvasElement): Film<number> => {
    const view = { width: canvas.width, height: canvas.height }
    const brush = canvas.getContext('2d')
    const draw = setUp(view, save)
    const middle = { x: view.width / 2, y: view.height / 2 }
    let line = -1
    let since = 0
    let now = 0
    let before: HTMLCanvasElement | null = null

    return {
      draw(next, seconds, isCalm) {
        if (next !== line) {
          before = line >= 0 && lines[next]!.shot !== lines[line]!.shot ? picture(view.width, view.height, copy => copy.drawImage(canvas, 0, 0)) : null
          line = next
          since = 0
        }
        else {
          since += seconds
        }
        now += seconds
        if (brush) {
          brush.clearRect(0, 0, view.width, view.height)
          draw(brush, { line, shot: lines[line]!.shot, since, now, isCalm })
          const left = 1 - since / FADE_SECONDS
          if (before && left > 0) {
            brush.globalAlpha = left
            brush.drawImage(before, 0, 0)
            brush.globalAlpha = 1
          }
          else {
            before = null
          }
        }
        return { zoom: 1, about: middle }
      },
    }
  }
}
