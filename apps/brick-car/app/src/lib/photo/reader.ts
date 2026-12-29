import type { PhotoCar, PhotoLength } from '@ld/brick-car-core'
import type { LabImage } from './colour'
import type { Marks } from './marks'
import type { ReadOptions } from './squares'
import { labImage } from './colour'
import { cutOut } from './cut-out'
import { guessFacing, guessMarks } from './first-guess'
import { guessLength, readSquares } from './squares'

/** Longest side of the picture that is read, in pixels: a dozen for every stud is plenty, and more is only slower. */
export const READ_SIZE = 220

export type ReaderRequest
  = | { id: number, kind: 'open', rgba: Uint8ClampedArray<ArrayBuffer>, width: number, height: number }
    | { id: number, kind: 'read', marks: Marks, options: ReadOptions }

export type ReaderReply
  = | { id: number, kind: 'opened', marks: Marks, facing: 'left' | 'right', length: PhotoLength }
    | { id: number, kind: 'read', photo: PhotoCar }

/**
 * Reads a picture of a car, off the main thread. It keeps the picture and the last cut-out, so changing the size or
 * the way the car faces is quick and only moving the marks cuts it out again.
 */
export function createReader() {
  let image: LabImage | null = null
  let cut: { marks: string, mask: Uint8Array } | null = null
  const maskFor = (from: LabImage, marks: Marks) => {
    const key = JSON.stringify(marks)
    if (cut?.marks !== key)
      cut = { marks: key, mask: cutOut(from, marks) }
    return cut.mask
  }
  return (request: ReaderRequest): ReaderReply => {
    if (request.kind === 'open') {
      image = labImage(request.rgba, request.width, request.height)
      cut = null
      const marks = guessMarks(image)
      return { id: request.id, kind: 'opened', marks, facing: guessFacing(maskFor(image, marks), image.width, marks), length: guessLength(marks) }
    }
    if (!image)
      throw new Error('There is no picture open.')
    return { id: request.id, kind: 'read', photo: readSquares(image, maskFor(image, request.marks), request.marks, request.options) }
  }
}
