import { useNavigate } from 'react-router'
import { HomeScreen } from '@/features/home/HomeScreen'
import { FOUND, HALL, NOTEBOOK, SETTINGS, STALL, SUNDAYS } from '@/lib/places'

export function HomePage() {
  const navigate = useNavigate()
  const goTo = (place: string) => () => void navigate(place)
  return <HomeScreen onOpen={goTo(STALL)} onHall={goTo(HALL)} onNotebook={goTo(NOTEBOOK)} onSundays={goTo(SUNDAYS)} onFound={goTo(FOUND)} onSettings={goTo(SETTINGS)} />
}
