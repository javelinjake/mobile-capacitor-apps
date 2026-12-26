import type { Tub } from '@ld/little-fixing-core'
import { bigBit } from '@/world/art/beach/big-bits'
import { BIG_SPOOL, paintBackOfShop, paintBelt, paintBigSpool, paintRollers, paintTubBack, paintTubFront } from '@/world/art/beach/tubs'

/** The village's own painting, as addresses for a page to show. Each is painted once. */

const kept = new Map<string, string>()

function once(key: string, paint: () => HTMLCanvasElement): string {
  let url = kept.get(key)
  if (url === undefined)
    kept.set(key, url = paint().toDataURL())
  return url
}

export const bitUrl = (id: string, isTurned: boolean) => once(`bit ${id} ${isTurned}`, () => bigBit(id, isTurned))
export const beltUrl = () => once('belt', paintBelt)
export const rollersUrl = (wide: number) => once(`rollers ${wide}`, () => paintRollers(wide))
export const spoolUrl = (turn: number, isLumpy: boolean) => once(`spool ${turn} ${isLumpy}`, () => paintBigSpool(turn, isLumpy))
export { BIG_SPOOL }

export function tubUrl(tub: Tub, side: 'back' | 'front' | 'lit', wide: number, tall: number) {
  return once(`tub ${tub} ${side} ${wide} ${tall}`, () => side === 'back' ? paintTubBack(tub, wide, tall) : paintTubFront(tub, wide, tall, side === 'lit'))
}

/** Big, and a new one for every size the page has ever been, so only the last is kept. */
let back: { key: string, url: string } | null = null
export function backUrl(width: number, height: number, floorFrom: number): string {
  const key = `${width} ${height} ${floorFrom}`
  if (back?.key !== key)
    back = { key, url: paintBackOfShop(width, height, floorFrom).toDataURL() }
  return back.url
}
