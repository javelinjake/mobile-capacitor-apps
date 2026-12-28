import type { Ref } from 'react'
import { useEffect, useState } from 'react'
import { BIG_SPOOL, TURNS } from '@/world/art/beach/tubs'
import { backUrl, spoolUrl } from './pictures'

/** Seconds for each turn of the spool. */
const TURN = 0.17

/** What you sorted, going round and round on to a spool. When things are calm it is on there already. */
export function WindingPicture({ ref, box, pixel, isLumpy, isCalm, onWound }: {
  ref: Ref<HTMLDivElement>
  box: { width: number, height: number }
  pixel: number
  isLumpy: boolean
  isCalm: boolean
  onWound: () => void
}) {
  const [turn, setTurn] = useState(isCalm ? TURNS : 0)
  const isWound = turn >= TURNS
  useEffect(() => {
    if (isWound)
      return onWound()
    const timer = setTimeout(() => setTurn(turn + 1), TURN * 1000)
    return () => clearTimeout(timer)
  }, [turn, isWound, onWound])

  const [width, height] = [Math.ceil(box.width / pixel), Math.ceil(box.height / pixel)]
  // As big as there is room for, in whole pixels.
  const times = Math.max(1, Math.min(2, Math.floor(Math.min(width / BIG_SPOOL.width, height / BIG_SPOOL.height)))) * pixel
  return (
    <div ref={ref} className="lf-sorting" role="img" aria-label={isWound ? (isLumpy ? 'A spool of lumpy filament' : 'A spool of speckled filament') : 'A spool, going round'}>
      <img alt="" src={backUrl(width, height, Math.round(height * 0.3))} style={{ left: 0, top: 0, width: width * pixel, height: height * pixel }} />
      <img
        alt=""
        className={isWound ? 'lf-spool lf-spool-done' : 'lf-spool'}
        src={spoolUrl(turn, isLumpy)}
        style={{ width: BIG_SPOOL.width * times, height: BIG_SPOOL.height * times, translate: `0 ${!isWound && turn % 2 === 1 ? pixel : 0}px` }}
      />
    </div>
  )
}
