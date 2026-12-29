import type { ReactNode } from 'react'
import { isLitAt } from '@ld/little-fixing-core'
import { useEffect, useMemo } from 'react'
import { PictureCanvas } from '@/components/PictureCanvas'
import { usePicture } from '@/lib/use-picture'
import { paintFarOut, paintShine, planFarOut, SHINE } from '@/world/art/lighthouse/far-out'

/** The sea at night, with somebody on the other side of it saying `words`, over and over. With things kept still the light only shines. */
export function Night({ words, isCalm, children }: { words: string, isCalm: boolean, children?: ReactNode }) {
  const picture = usePicture(340)
  const { width, height, brush } = picture
  const pictures = useMemo(() => {
    const plan = planFarOut(width, height)
    return { ...plan, night: paintFarOut(width, height), shine: paintShine(plan.horizon - plan.lamp, height - plan.lamp) }
  }, [width, height])

  useEffect(() => {
    const on = brush()
    if (!on)
      return
    const { x, lamp, night, shine } = pictures
    let [wasLit, frame, began]: [boolean | null, number, number | null] = [null, 0, null]
    const draw = (isLit: boolean) => {
      if (isLit === wasLit)
        return
      wasLit = isLit
      on.drawImage(night, 0, 0)
      if (isLit)
        on.drawImage(shine, x - Math.floor(SHINE.wide / 2), lamp - SHINE.up)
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
  }, [brush, pictures, words, isCalm])

  return (
    <div ref={picture.box} data-arrows data-haptics="none" className="relative size-full overflow-hidden">
      <PictureCanvas picture={picture} className="" role="img" aria-label={isCalm ? 'The sea at night, and one light a long way out, shining.' : 'The sea at night, and one light a long way out, going on and off.'} />
      {children}
    </div>
  )
}
