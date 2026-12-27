import type { Beach, Ending, Scoop } from '@ld/high-tide-core'
import type { FileToShare } from '@ld/native'
import type { RefObject } from 'react'
import type { ClipFrames } from '@/lib/clip/clip-frames'
import { useMediaQuery } from '@ld/react-utils'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createClipFrames } from '@/lib/clip/clip-frames'
import { clipFile, makePictures, playClip, recordClip } from '@/lib/clip/record'
import { preparePicture } from '@/lib/drawing/painter'

/** `making` while it records, which is as long as it lasts. */
export type ClipState = 'making' | 'ready' | 'playing'

export interface Clip {
  canvasRef: RefObject<HTMLCanvasElement | null>
  state: ClipState
  /** The clip, or three pictures where a phone cannot record one. Nothing until it is made. */
  files?: readonly FileToShare[]
  ending: Ending
  moments: ClipFrames['moments']
  play: () => void
}

/** Makes the clip as the screen opens, showing it as it goes, and plays it again whenever it is asked to. */
export function useClip(beach: Beach, scoops: readonly Scoop[], goes: number): Clip {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frames = useMemo(() => createClipFrames(beach, scoops, goes), [beach, scoops, goes])
  const [files, setFiles] = useState<readonly FileToShare[]>()
  const [isPlaying, setPlaying] = useState(false)
  const playing = useRef<AbortController | null>(null)
  const wantsStill = useMediaQuery('(prefers-reduced-motion: reduce)')

  useEffect(() => {
    const making = new AbortController()
    async function make() {
      await Promise.all([document.fonts.ready, preparePicture()])
      const shown = canvasRef.current
      if (making.signal.aborted || !shown)
        return
      // With less movement it is recorded out of sight, and only its last picture is put up.
      const canvas = wantsStill ? Object.assign(document.createElement('canvas'), { width: shown.width, height: shown.height }) : shown
      const clip = await recordClip(canvas, frames, making.signal)
      if (making.signal.aborted)
        return
      const pictures = clip ? [clipFile(clip)] : await makePictures(frames)
      if (making.signal.aborted)
        return
      const pen = shown.getContext('2d')
      if (pen)
        frames.draw(pen, frames.moments[2])
      setFiles(pictures)
    }
    void make()
    return () => making.abort()
  }, [frames, wantsStill])

  useEffect(() => () => playing.current?.abort(), [])

  function play() {
    const pen = canvasRef.current?.getContext('2d')
    if (!pen || !files || isPlaying)
      return
    playing.current = new AbortController()
    setPlaying(true)
    void playClip(pen, frames, playing.current.signal).then(() => setPlaying(false))
  }

  return { canvasRef, state: files ? isPlaying ? 'playing' : 'ready' : 'making', files, ending: frames.ending, moments: frames.moments, play }
}
