import { createBrowserRouter, Navigate } from 'react-router'
import { EditSetPage } from '@/pages/EditSetPage'
import { ExercisePickerPage } from '@/pages/ExercisePickerPage'
import { FinishPage } from '@/pages/FinishPage'
import { HistoryDetailPage, HistoryPage } from '@/pages/HistoryPage'
import { PlanPage } from '@/pages/PlanPage'
import { TodayPage } from '@/pages/TodayPage'
import { WelcomePage } from '@/pages/WelcomePage'
import { WorkoutPage } from '@/pages/WorkoutPage'
import { GymShell } from '@/routes/GymShell'
import { pages } from '@/routes/pages'

export const router = createBrowserRouter([
  {
    Component: GymShell,
    children: [
      { path: '/', Component: TodayPage },
      { path: '/exercises', Component: ExercisePickerPage },
      { path: '/workout', Component: WorkoutPage },
      { path: '/sets/:setId', Component: EditSetPage },
      { path: '/plan', Component: PlanPage },
      { path: '/finish', Component: FinishPage },
      { path: '/history', Component: HistoryPage },
      { path: '/history/:id', Component: HistoryDetailPage },
      { path: '/history/:id/sets/:setId', Component: EditSetPage },
      { path: '/history/:id/add/:moveId', Component: EditSetPage },
      { path: '/guide', lazy: pages.guide },
      { path: '/progress', lazy: pages.progress },
      { path: '/progress/:exerciseId', lazy: pages.exerciseProgress },
      { path: '/programmes', lazy: pages.programmes },
      { path: '/programmes/:id', lazy: pages.programme },
      { path: '/programmes/:id/round-up', lazy: pages.roundUp },
      { path: '/library', lazy: pages.library },
      { path: '/library/:id', lazy: pages.libraryDetail },
      { path: '/finder', lazy: pages.finder },
      { path: '/preview', lazy: pages.preview },
      { path: '/settings', lazy: pages.settings },
      { path: '/settings/kit', lazy: pages.kit },
      { path: '/settings/backup', lazy: pages.backup },
      { path: '/about', lazy: pages.about },
      { path: '/welcome', Component: WelcomePage },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
