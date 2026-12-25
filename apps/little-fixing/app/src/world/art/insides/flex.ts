import type { Tone } from '../kit/colours'
import { paintHangingLamp } from '../kit/lamps'
import { picture } from '../paint'

/** How much of the flex shows, a row at a time from the top. The ceiling is not there, so it comes out of nowhere gently. */
const FADES = [0.12, 0.12, 0.3, 0.3, 0.5, 0.5, 0.72, 0.72]

/** A lamp that hangs over the middle of a room and not against a wall. The same size as `paintHangingLamp`, and lit the same way. */
export function paintLampOnAFlex({ tone, drop }: { tone: Tone, drop: number }) {
  const lamp = paintHangingLamp({ tone, drop })
  return picture(lamp.width, lamp.height, (brush) => {
    FADES.forEach((alpha, row) => {
      brush.globalAlpha = alpha
      brush.drawImage(lamp, 0, row, lamp.width, 1, 0, row, lamp.width, 1)
    })
    brush.globalAlpha = 1
    const rest = lamp.height - FADES.length
    brush.drawImage(lamp, 0, FADES.length, lamp.width, rest, 0, FADES.length, lamp.width, rest)
  })
}
