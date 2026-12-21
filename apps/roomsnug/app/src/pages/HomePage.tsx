import { useEffect } from 'react'
import { HomeScreen } from '@/features/home/HomeScreen'
import { applyTheme, themeFor } from '@/lib/theme/apply-theme'

export function HomePage() {
  // Outside a room the theme is today's.
  useEffect(() => applyTheme(themeFor()), [])
  return <HomeScreen />
}
