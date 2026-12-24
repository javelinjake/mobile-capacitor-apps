import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { isCancellation } from './errors'
import { toBase64 } from './files'
import { isNativePlatform } from './platform'

export interface FileToShare {
  /** The bytes, e.g. from `canvas.toBlob` or a `MediaRecorder`. Its type is the file's type. */
  blob: Blob
  /** File name with its extension, e.g. `my-score.png`. */
  filename: string
}

export interface ShareWords {
  title?: string
  text?: string
}

export interface ShareImageOptions extends FileToShare, ShareWords {}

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
 * Shares files somebody made (a clip, a few pictures) with the share sheet: on native they are written to the cache
 * directory (which the OS clears) and their uris shared; on the web they go through the Web Share API when the browser
 * can share files, and are downloaded otherwise. On an iPhone the sheet offers to save a picture or a video to the photo
 * library, with no permission asked for beforehand. Never throws.
 */
export async function shareFiles(files: readonly FileToShare[], { title, text }: ShareWords = {}): Promise<ShareImageResult> {
  if (isNativePlatform()) {
    try {
      const uris: string[] = []
      for (const { blob, filename } of files) {
        const { uri } = await Filesystem.writeFile({ path: filename, data: await toBase64(blob), directory: Directory.Cache })
        uris.push(uri)
      }
      await Share.share({ title, text, files: uris, dialogTitle: title })
      return 'shared'
    }
    catch (error) {
      return isCancellation(error) ? 'cancelled' : 'unavailable'
    }
  }

  const nav = typeof navigator === 'undefined' ? undefined : navigator
  if (nav?.share && nav.canShare && typeof File !== 'undefined') {
    const data: ShareData = {
      files: files.map(({ blob, filename }) => new File([blob], filename, { type: blob.type || 'image/png' })),
      ...(title ? { title } : {}),
      ...(text ? { text } : {}),
    }
    if (nav.canShare({ files: data.files })) {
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
    for (const { blob, filename } of files)
      download(blob, filename)
    return 'downloaded'
  }
  catch {
    return 'unavailable'
  }
}

/** Shares one picture (a score card, a results grid): `shareFiles` with a single file. */
export function shareImage({ blob, filename, title, text }: ShareImageOptions): Promise<ShareImageResult> {
  return shareFiles([{ blob, filename }], { title, text })
}
