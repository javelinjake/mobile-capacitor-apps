import { HomeScreen } from '@/features/home/HomeScreen'
import { StartScreen } from '@/features/start/StartScreen'
import { useSave } from '@/lib/save/game'

export function HomePage() {
  return useSave().starter ? <HomeScreen /> : <StartScreen />
}
