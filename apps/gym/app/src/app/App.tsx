import { hideSplashScreen, setStatusBarAppearance } from '@ld/native'
import { useNativeFeel } from '@ld/native/react'
import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { WorkoutProvider } from '@/app/WorkoutProvider'
import { haptics } from '@/lib/feedback/haptics'
import { preloadPages } from '@/routes/pages'
import { router } from '@/routes/router'
import { appMeta } from '../../app.meta'

export function App() {
  useNativeFeel(haptics)
  useEffect(() => {
    void setStatusBarAppearance({ light: false, backgroundColor: appMeta.backgroundColor })
    void hideSplashScreen()
  }, [])
  useEffect(() => preloadPages(), [])

  return (
    <WorkoutProvider>
      <RouterProvider router={router} />
    </WorkoutProvider>
  )
}
