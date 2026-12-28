import type { Pace } from '@ld/one-lap-core'
import type { LapCard } from './lap-card'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { raceApi } from '@/lib/race/race-api'
import { raceKeys } from '@/lib/race/race-keys'
import { drawLapCard } from './lap-card'

/**
 * The link that opens your lap. Asked for as the screen opens, because a phone only lets a share sheet up straight after
 * a press. A lap that has only just finished may still be on its way, so it is asked for a few times.
 */
export function useLapLink(day: string, pace: Pace, isReady: boolean) {
  return useQuery({ queryKey: raceKeys.link(day, pace), queryFn: () => raceApi.shareLap({ day, pace }), enabled: isReady, retry: 4, retryDelay: 1000, staleTime: Infinity })
}

/** The picture of a lap, and somewhere to show it from. */
export function useLapPicture(card: LapCard | null) {
  const [picture, setPicture] = useState<{ blob: Blob, url: string } | null>(null)
  const key = card && JSON.stringify([card.track, card.about, card.time, card.name, card.place])

  useEffect(() => {
    if (!card)
      return
    let isGone = false
    let url = ''
    void drawLapCard(card).then((blob) => {
      if (isGone)
        return
      url = URL.createObjectURL(blob)
      setPicture({ blob, url })
    }).catch(() => undefined)
    return () => {
      isGone = true
      URL.revokeObjectURL(url)
    }
    // The words on it say whether it has changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return picture
}
