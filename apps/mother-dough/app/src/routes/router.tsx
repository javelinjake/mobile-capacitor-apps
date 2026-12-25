import { createBrowserRouter, Navigate } from 'react-router'
import { HOME } from '@/lib/places'
import { BakePage } from '@/pages/BakePage'
import { BuyPage } from '@/pages/BuyPage'
import { DoubledPage } from '@/pages/DoubledPage'
import { FamilyPage } from '@/pages/FamilyPage'
import { FeedPage } from '@/pages/FeedPage'
import { GiftPage } from '@/pages/GiftPage'
import { HomePage } from '@/pages/HomePage'
import { JarsPage } from '@/pages/JarsPage'
import { NamePage } from '@/pages/NamePage'
import { OrphanPage } from '@/pages/OrphanPage'
import { PiecesPage } from '@/pages/PiecesPage'
import { PrivacyPage } from '@/pages/PrivacyPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { SplitPage } from '@/pages/SplitPage'
import { TownPage } from '@/pages/TownPage'

/** Every screen. Spelt out, and the same as in `lib/places.ts`, because tooling reads this file for the addresses. */
export const router = createBrowserRouter([
  { path: '/', Component: HomePage },
  { path: '/gift/:code', Component: GiftPage },
  { path: '/orphan', Component: OrphanPage },
  { path: '/feed', Component: FeedPage },
  { path: '/doubled', Component: DoubledPage },
  { path: '/bake', Component: BakePage },
  { path: '/split', Component: SplitPage },
  { path: '/family', Component: FamilyPage },
  { path: '/family/pieces', Component: PiecesPage },
  { path: '/jars', Component: JarsPage },
  { path: '/jars/buy', Component: BuyPage },
  { path: '/settings', Component: SettingsPage },
  { path: '/settings/town', Component: TownPage },
  { path: '/settings/name', Component: NamePage },
  { path: '/privacy', Component: PrivacyPage },
  { path: '*', element: <Navigate to={HOME} replace /> },
])
