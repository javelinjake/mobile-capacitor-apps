import type { FileToShare } from '@ld/native'
import type { ClipFrames } from './clip-frames'
import { CLIP } from './clip-frames'

/**
 * Best first. An mp4 with H.264 in it plays in every chat on every phone, so anything else is only for a browser that
 * cannot make one.
 */
const TYPES = ['video/mp4;codecs=avc1.4D401F', 'video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
const FRAMES_A_SECOND = 30
const BITS_A_SECOND = 4_000_000
/** A frame that took longer than this was held up by something else, and the clip should not jump because of it. */
const LONGEST_FRAME = 0.1

/** What this phone can record, or nothing when it cannot. */
export function recordingType(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || !('captureStream' in HTMLCanvasElement.prototype))
    return undefined
  return TYPES.find(type => MediaRecorder.isTypeSupported(type))
}

/** Plays the clip on a canvas once, from the start. Resolves at the end, or as soon as it is told to stop. */
export function playClip(pen: CanvasRenderingContext2D, frames: ClipFrames, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    let seconds = 0
    let last: number | undefined
    function next(now: number) {
      if (signal.aborted) {
        resolve()
        return
      }
      seconds += last === undefined ? 0 : Math.min(LONGEST_FRAME, (now - last) / 1000)
      last = now
      frames.drawAt(pen, seconds)
      if (seconds >= CLIP.seconds)
        resolve()
      else
        requestAnimationFrame(next)
    }
    requestAnimationFrame(next)
  })
}

/** Records the clip while it plays, so it takes as long as it lasts. Nothing when this phone cannot, or was stopped. */
export async function recordClip(canvas: HTMLCanvasElement, frames: ClipFrames, signal: AbortSignal): Promise<Blob | undefined> {
  const mimeType = recordingType()
  const pen = canvas.getContext('2d')
  if (!mimeType || !pen)
    return undefined
  try {
    frames.drawAt(pen, 0)
    const recorder = new MediaRecorder(canvas.captureStream(FRAMES_A_SECOND), { mimeType, videoBitsPerSecond: BITS_A_SECOND })
    const parts: Blob[] = []
    recorder.addEventListener('dataavailable', ({ data }) => parts.push(data))
    const isDone = new Promise<void>((resolve, reject) => {
      recorder.addEventListener('stop', () => resolve(), { once: true })
      recorder.addEventListener('error', () => reject(new Error('The recorder stopped.')), { once: true })
    })
    // Nothing is drawn while the game is out of sight, and a recorder left running would put a long still in the clip.
    const wait = () => {
      if (recorder.state !== 'inactive')
        document.hidden ? recorder.pause() : recorder.resume()
    }
    recorder.start()
    document.addEventListener('visibilitychange', wait)
    await Promise.race([playClip(pen, frames, signal), isDone])
    document.removeEventListener('visibilitychange', wait)
    if (recorder.state !== 'inactive')
      recorder.stop()
    await isDone
    const clip = new Blob(parts, { type: mimeType.split(';')[0] })
    return signal.aborted || clip.size === 0 ? undefined : clip
  }
  catch {
    return undefined
  }
}

export const clipFile = (clip: Blob): FileToShare => ({ blob: clip, filename: clip.type === 'video/mp4' ? 'high-tide.mp4' : 'high-tide.webm' })

const PICTURES = ['high-tide-1-before.png', 'high-tide-2-tide.png', 'high-tide-3-after.png']

/** Before, during and after, for a phone that cannot record. */
export async function makePictures(frames: ClipFrames): Promise<FileToShare[]> {
  const canvas = document.createElement('canvas')
  canvas.width = CLIP.width
  canvas.height = CLIP.height
  const pen = canvas.getContext('2d')
  const pictures: FileToShare[] = []
  for (const [index, step] of frames.moments.entries()) {
    if (!pen)
      break
    frames.draw(pen, step)
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
    if (blob)
      pictures.push({ blob, filename: PICTURES[index]! })
  }
  return pictures
}
