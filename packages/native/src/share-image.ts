import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { isCancellation } from './errors'
import { toBase64 } from './files'
import { isNativePlatform } from './platform'

export interface ShareImageOptions {
  /** The picture, e.g. from `canvas.toBlob` or a rendered results card. */
  blob: Blob
  /** File name with its extension, e.g. `my-score.png`. */
  filename: string
  title?: string
  text?: string
}

export type ShareImageResult = 'shared' | 'cancelled' | 'unavailable' | 'downloaded'

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

/**
 * Shares a picture (a score card, a results grid) with the share sheet: on native the file is written to the cache
 * directory (which the OS clears) and its uri shared; on the web it goes through the Web Share API when the browser
 * can share files, and is downloaded otherwise. Never throws.
 */
export async function shareImage(options: ShareImageOptions): Promise<ShareImageResult> {
  const { blob, filename, title, text } = options

  if (isNativePlatform()) {
    try {
      const { uri } = await Filesystem.writeFile({ path: filename, data: await toBase64(blob), directory: Directory.Cache })
      await Share.share({ title, text, files: [uri], dialogTitle: title })
      return 'shared'
    }
    catch (error) {
      return isCancellation(error) ? 'cancelled' : 'unavailable'
    }
  }

  const nav = typeof navigator === 'undefined' ? undefined : navigator
  if (nav?.share && nav.canShare && typeof File !== 'undefined') {
    const file = new File([blob], filename, { type: blob.type || 'image/png' })
    const data: ShareData = { files: [file], ...(title ? { title } : {}), ...(text ? { text } : {}) }
    if (nav.canShare({ files: [file] })) {
      try {
        await nav.share(data)
        return 'shared'
      }
      catch (error) {
        // AbortError: the person closed the sheet. Anything else (no user gesture, a policy) falls back to a download.
        if (isCancellation(error) || (error instanceof Error && error.name === 'AbortError'))
          return 'cancelled'
      }
    }
  }

  try {
    download(blob, filename)
    return 'downloaded'
  }
  catch {
    return 'unavailable'
  }
}
