import type { ReactNode } from 'react'
import { isLitAt } from '@ld/little-fixing-core'
import { useEffect, useMemo, useRef } from 'react'
import { pixelFor, useBox } from '@/lib/use-box'
import { paintFarOut, paintShine, planFarOut, SHINE } from '@/world/art/lighthouse/far-out'

const ORDINARY = { width: 374, height: 340 }

/** The sea at night, with somebody on the other side of it saying `words`, over and over. With things kept still the light only shines. */
export function Night({ words, isCalm, children }: { words: string, isCalm: boolean, children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { width: wide, height: high } = useBox(box, ORDINARY)
  const pixel = pixelFor(wide, high)
  const [width, height] = [Math.ceil(wide / pixel), Math.ceil(high / pixel)]
  const pictures = useMemo(() => {
    const plan = planFarOut(width, height)
    return { ...plan, night: paintFarOut(width, height), shine: paintShine(plan.horizon - plan.lamp, height - plan.lamp) }
  }, [width, height])

  useEffect(() => {
    const brush = canvas.current?.getContext('2d')
    if (!brush)
      return
    const { x, lamp, night, shine } = pictures
    let [wasLit, frame, began]: [boolean | null, number, number | null] = [null, 0, null]
    const draw = (isLit: boolean) => {
      if (isLit === wasLit)
        return
      wasLit = isLit
      brush.drawImage(night, 0, 0)
      if (isLit)
        brush.drawImage(shine, x - Math.floor(SHINE.wide / 2), lamp - SHINE.up)
    }
    if (isCalm) {
      draw(true)
      return
    }
    const step = (time: number) => {
      began ??= time
      draw(isLitAt(words, time - began))
      frame = requestAnimationFrame(step)
    }
    draw(false)
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [pictures, words, isCalm])

  return (
    <div ref={box} data-arrows data-haptics="none" className="relative size-full overflow-hidden">
      <canvas ref={canvas} role="img" aria-label={isCalm ? 'The sea at night, and one light a long way out, shining.' : 'The sea at night, and one light a long way out, going on and off.'} width={width} height={height} className="lf-bench" style={{ width: width * pixel, height: height * pixel }} />
      {children}
    </div>
  )
}
