import type { RefObject } from 'react'
import type { Brush } from '@/world/art/paint'
import { useCallback, useRef } from 'react'
import { pixelFor, useBox } from './use-box'

/** How wide any of them is on an ordinary phone. */
const ORDINARY = 374

export interface Picture {
  /** What it fills. */
  box: RefObject<HTMLDivElement | null>
  canvas: RefObject<HTMLCanvasElement | null>
  /** Points to one art pixel, and the size of the picture in those. */
  pixel: number
  width: number
  height: number
  /** Null when there is nothing to paint on. */
  brush: () => Brush | null
}

/**
 * A picture painted in art pixels, as big as whatever it is in: `<div ref={picture.box}>` with a `<PictureCanvas>` in it.
 * Every page with a picture of its own starts from this. `tall` is how high it is on an ordinary phone, until this one has
 * been drawn. One that `isFine` picks its own size of pixel, and is given a point for each.
 */
export function usePicture(tall: number, { isFine = false } = {}): Picture {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { width: wide, height: high } = useBox(box, { width: ORDINARY, height: tall })
  const pixel = isFine ? 1 : pixelFor(wide, high)
  const brush = useCallback(() => {
    const found = canvas.current?.getContext('2d') ?? null
    if (found)
      found.imageSmoothingEnabled = false
    return found
  }, [])
  return { box, canvas, pixel, width: Math.ceil(wide / pixel), height: Math.ceil(high / pixel), brush }
}
