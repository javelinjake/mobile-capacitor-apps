import type { CarDocument } from '@ld/brick-car-core'
import { useEffect, useState } from 'react'

/** How many pictures are kept in memory. Each is a data URL of tens of kilobytes, and every edit makes a new one. */
export const THUMBNAIL_CACHE_LIMIT = 40

/** Least recently used first: a Map keeps insertion order, and a picture that is used again moves to the end. */
const cache = new Map<string, string>()

export function rememberThumbnail(key: string, url: string) {
  cache.delete(key)
  cache.set(key, url)
  for (const oldest of cache.keys()) {
    if (cache.size <= THUMBNAIL_CACHE_LIMIT)
      break
    cache.delete(oldest)
  }
}

export function recallThumbnail(key: string): string | undefined {
  const url = cache.get(key)
  if (url !== undefined)
    rememberThumbnail(key, url)
  return url
}

/** A picture of the car, drawn after the first paint and kept for as long as the revision stays the same. */
export function useCarThumbnail(car: CarDocument, width = 320, height = 200) {
  const key = `${car.revisionId}:${width}x${height}`
  const [url, setUrl] = useState(cache.get(key) ?? '')
  useEffect(() => {
    const known = recallThumbnail(key)
    if (known !== undefined) {
      setUrl(known)
      return
    }
    const id = requestAnimationFrame(() => {
      void import('@/lib/engine/thumbnails').then(({ carThumbnail }) => {
        const made = carThumbnail(car, width, height)
        if (made)
          rememberThumbnail(key, made)
        setUrl(made)
      })
    })
    return () => cancelAnimationFrame(id)
  }, [key, car, width, height])
  return url
}
