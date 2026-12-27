import type { Month } from '@ld/little-fixing-core'

export const headingOf = (month: Month) => `playtest-${month}`

/** Scrolls something on the page to the top of it, and takes the keyboard and a screen reader there as well. */
export function comeTo(place: HTMLElement | null) {
  place?.scrollIntoView?.({ block: 'start' })
  place?.focus({ preventScroll: true })
}
