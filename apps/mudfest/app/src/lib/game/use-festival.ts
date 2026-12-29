import type { FestivalView } from './festival'
import { useSyncExternalStore } from 'react'
import { festival } from './game'

/** The game as the screens see it: new five times a second while a day is on, and at once after anything you do. */
export function useFestival(): FestivalView {
  return useSyncExternalStore(festival.subscribe, festival.getView, festival.getView)
}
