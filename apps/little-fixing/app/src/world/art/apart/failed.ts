import type { apart } from '@ld/little-fixing-core'
import type { Bits } from './things'
import { broken } from '../icons/breaks'

/** The bit that failed, broken the way it broke, this many times the size it is in the thing. It has `FALLS` of room all round. */
export function paintFailed({ failed }: apart.Thing, { failed: { draw, at, goes } }: Bits, times = 1): HTMLCanvasElement {
  const [width, height] = [failed.at[2] * times, failed.at[3] * times]
  const long = goes === 'left' || goes === 'right' ? width : height
  return broken(draw(width, height), failed.how, { at: Math.round(at * long), goes })
}
