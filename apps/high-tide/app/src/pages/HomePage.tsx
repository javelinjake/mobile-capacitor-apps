import { currentBeach } from '@ld/high-tide-core'
import { HomeScreen } from '@/features/home/HomeScreen'
import { useSave } from '@/lib/save/game'

export function HomePage() {
  // The beach behind the title is drawn once, so another one is another screen.
  return <HomeScreen key={currentBeach(useSave()).id} />
}
