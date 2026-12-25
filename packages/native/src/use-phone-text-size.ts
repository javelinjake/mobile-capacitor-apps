import { useEffect } from 'react'
import { isIos } from './platform'
import { useAppState } from './use-app-state'

/** What an iPhone's own body text is before anybody changes it, in pixels. */
const IPHONE_BODY = 17
const LARGEST = 1.4

/** How much bigger than usual the phone's text is. Never smaller than the app was drawn, and never more than `largest`. */
export function textScale(bodyPixels: number, largest = LARGEST): number {
  return Number.isFinite(bodyPixels) ? Math.min(largest, Math.max(1, bodyPixels / IPHONE_BODY)) : 1
}

function readBodySize(): number {
  const probe = document.createElement('span')
  // Only Apple's web view knows this font. It's the one that grows with Settings, Display & Brightness, Text Size.
  probe.style.font = '-apple-system-body'
  document.body.append(probe)
  const size = Number.parseFloat(getComputedStyle(probe).fontSize)
  probe.remove()
  return size
}

/**
 * Makes everything sized in `rem` follow the text size chosen on the iPhone, now and each time the app comes back.
 * Android's web view already does this to the words by itself, so nothing happens there or on the web.
 */
export function usePhoneTextSize({ largest = LARGEST }: { largest?: number } = {}): void {
  const { isActive } = useAppState()
  useEffect(() => {
    if (isActive && isIos())
      document.documentElement.style.fontSize = `${textScale(readBodySize(), largest) * 100}%`
  }, [isActive, largest])
}
