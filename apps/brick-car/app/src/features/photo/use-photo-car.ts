import type { PhotoCar, PhotoCell } from '@ld/brick-car-core'
import type { Marks } from '@/lib/photo/marks'
import type { ReaderReply, ReaderRequest } from '@/lib/photo/reader'
import type { ReadOptions } from '@/lib/photo/squares'
import { carFromPhoto, PHOTO_CAR } from '@ld/brick-car-core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { scaleMarks } from '@/lib/photo/marks'
import { READ_SIZE } from '@/lib/photo/reader'

/** The picture as it is shown. Never sent anywhere, and let go of when the screen closes. */
export interface Picture {
  url: string
  width: number
  height: number
}

type Request = ReaderRequest extends infer R ? R extends ReaderRequest ? Omit<R, 'id'> : never : never

/** Talks to the reader. Only the answer to the latest question counts. */
function useReader(onReply: (reply: ReaderReply) => void, onFail: () => void) {
  const worker = useRef<Worker | null>(null)
  const latest = useRef(0)
  const handlers = useRef({ onReply, onFail })
  useEffect(() => {
    handlers.current = { onReply, onFail }
  })
  useEffect(() => () => {
    worker.current?.terminate()
    worker.current = null
  }, [])
  return useCallback((request: Request) => {
    if (!worker.current) {
      const made = new Worker(new URL('../../lib/photo/reader.worker.ts', import.meta.url), { type: 'module' })
      made.addEventListener('message', (event: MessageEvent<ReaderReply>) => {
        if (event.data.id === latest.current)
          handlers.current.onReply(event.data)
      })
      made.addEventListener('error', () => handlers.current.onFail())
      worker.current = made
    }
    worker.current.postMessage({ ...request, id: ++latest.current })
  }, [])
}

/** Everything the photo screen knows: the picture, the marks on it, and the car they make. Marks are in shown pixels. */
export function usePhotoCar(onFail: () => void) {
  const [picture, setPicture] = useState<Picture | null>(null)
  const [marks, setMarks] = useState<Marks | null>(null)
  const [options, setOptions] = useState<ReadOptions>({ length: 12, width: 4, facing: 'left' })
  const [photo, setPhoto] = useState<PhotoCar | null>(null)
  const [busy, setBusy] = useState(false)
  const shrink = useRef(1)

  const ask = useReader((reply) => {
    if (reply.kind === 'read') {
      setPhoto(reply.photo)
      setBusy(false)
      return
    }
    const next = { ...options, facing: reply.facing, length: reply.length }
    setMarks(scaleMarks(reply.marks, 1 / shrink.current))
    setOptions(next)
    ask({ kind: 'read', marks: reply.marks, options: next })
  }, () => {
    setBusy(false)
    onFail()
  })

  const open = async (blob: Blob) => {
    setBusy(true)
    setPhoto(null)
    setMarks(null)
    try {
      const bitmap = await createImageBitmap(blob)
      const { width, height } = bitmap
      const by = Math.min(1, READ_SIZE / Math.max(width, height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(width * by)
      canvas.height = Math.round(height * by)
      const context = canvas.getContext('2d', { willReadFrequently: true })!
      context.imageSmoothingQuality = 'high'
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      bitmap.close()
      shrink.current = by
      setPicture({ url: URL.createObjectURL(blob), width, height })
      ask({ kind: 'open', rgba: context.getImageData(0, 0, canvas.width, canvas.height).data as Uint8ClampedArray<ArrayBuffer>, width: canvas.width, height: canvas.height })
    }
    catch {
      setBusy(false)
      onFail()
    }
  }

  const url = picture?.url
  useEffect(() => () => {
    if (url)
      URL.revokeObjectURL(url)
  }, [url])

  const read = (from: Marks, how: ReadOptions) => {
    setBusy(true)
    ask({ kind: 'read', marks: scaleMarks(from, shrink.current), options: how })
  }

  // Only to look at, so its ids are the same each time but for the revision: that is what tells its pictures apart.
  const revision = useRef(0)
  const car = useMemo(() => photo && { ...carFromPhoto({ ...photo, width: options.width }, { name: 'Photo car', now: 0, random: () => 0.5 }), revisionId: `photo-${++revision.current}` }, [photo, options.width])

  return {
    picture,
    marks,
    options,
    photo,
    car,
    busy,
    open,
    clear: () => {
      setPicture(null)
      setMarks(null)
      setPhoto(null)
    },
    /** While a mark is being dragged. */
    moveMarks: setMarks,
    /** When it is let go: read the picture again. */
    settleMarks: () => marks && read(marks, options),
    setOption: (change: Partial<ReadOptions>) => {
      const next = { ...options, ...change }
      setOptions(next)
      // How wide the car is does not come from the picture, so there is nothing to read again.
      if (marks && (change.length || change.facing))
        read(marks, next)
    },
    /** Put a colour on a square, or take it away. */
    paint: (band: number, z: number, colour: string | null) => setPhoto((from) => {
      if (!from)
        return from
      const bands: Array<Array<PhotoCell | null>> = Array.from({ length: PHOTO_CAR.maxBands }, (_, b) => Array.from({ length: from.length }, (_unused, at) => from.bands[b]?.[at] ?? null))
      bands[band]![z] = colour ? { colour, cover: 1 } : null
      return { ...from, bands }
    }),
    /** Change every square of one colour to another. */
    swap: (from: string, to: string) => setPhoto(now => now && { ...now, bands: now.bands.map(row => row.map(cell => cell?.colour === from ? { ...cell, colour: to } : cell)) }),
  }
}
