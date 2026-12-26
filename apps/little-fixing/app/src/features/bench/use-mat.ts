import type { RefObject } from 'react'
import type { BoxSize } from '@/lib/use-box'
import type { Brush } from '@/world/art/paint'
import { useCallback, useRef } from 'react'
import { pixelFor, useBox } from '@/lib/use-box'

export interface Mat {
  box: RefObject<HTMLDivElement | null>
  canvas: RefObject<HTMLCanvasElement | null>
  /** Points to one art pixel, and the size of the picture in those. */
  pixel: number
  width: number
  height: number
  /** Null when there is nothing to paint on. */
  brush: () => Brush | null
}

/** A canvas as big as the mat. `ordinary` is how big that is on an ordinary phone, until this one has been drawn. */
export function useMat(ordinary: BoxSize): Mat {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { width: wide, height: high } = useBox(box, ordinary)
  const pixel = pixelFor(wide, high)
  const brush = useCallback(() => {
    const found = canvas.current?.getContext('2d') ?? null
    if (found)
      found.imageSmoothingEnabled = false
    return found
  }, [])
  return { box, canvas, pixel, width: Math.ceil(wide / pixel), height: Math.ceil(high / pixel), brush }
}
