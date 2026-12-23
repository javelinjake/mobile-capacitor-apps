import { createBrowserRouter, Navigate } from 'react-router'
import { AboutPage } from '@/pages/AboutPage'
import { BackupPage } from '@/pages/BackupPage'
import { EditSetPage } from '@/pages/EditSetPage'
import { ExercisePickerPage } from '@/pages/ExercisePickerPage'
import { ExerciseProgressPage } from '@/pages/ExerciseProgressPage'
import { FinderPage } from '@/pages/FinderPage'
import { FinishPage } from '@/pages/FinishPage'
import { GuidePage } from '@/pages/GuidePage'
import { HistoryDetailPage, HistoryPage } from '@/pages/HistoryPage'
import { KitPage } from '@/pages/KitPage'
import { LibraryDetailPage } from '@/pages/LibraryDetailPage'
import { LibraryPage } from '@/pages/LibraryPage'
import { PlanPage } from '@/pages/PlanPage'
import { PreviewPage } from '@/pages/PreviewPage'
import { ProgrammePage } from '@/pages/ProgrammePage'
import { ProgrammesPage } from '@/pages/ProgrammesPage'
import { ProgressPage } from '@/pages/ProgressPage'
import { RoundUpPage } from '@/pages/RoundUpPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { TodayPage } from '@/pages/TodayPage'
import { WelcomePage } from '@/pages/WelcomePage'
import { WorkoutPage } from '@/pages/WorkoutPage'
import { GymShell } from '@/routes/GymShell'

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
      { path: '/guide', Component: GuidePage },
      { path: '/progress', Component: ProgressPage },
      { path: '/progress/:exerciseId', Component: ExerciseProgressPage },
      { path: '/programmes', Component: ProgrammesPage },
      { path: '/programmes/:id', Component: ProgrammePage },
      { path: '/programmes/:id/round-up', Component: RoundUpPage },
      { path: '/library', Component: LibraryPage },
      { path: '/library/:id', Component: LibraryDetailPage },
      { path: '/finder', Component: FinderPage },
      { path: '/preview', Component: PreviewPage },
      { path: '/settings', Component: SettingsPage },
      { path: '/settings/kit', Component: KitPage },
      { path: '/settings/backup', Component: BackupPage },
      { path: '/about', Component: AboutPage },
      { path: '/welcome', Component: WelcomePage },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
