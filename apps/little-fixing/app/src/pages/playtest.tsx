import type { ReactNode } from 'react'
import type { PageProps, PageRoom } from '@/components/page-props'
import { lazy, Suspense } from 'react'
import { IS_DEV_BUILD } from '@/lib/ticket-store'

interface PlaytestPage { playtest: { room: PageRoom, Page: (props: PageProps<'playtest'>) => ReactNode } }

/**
 * The page a test build has and no other: a build for the stores has neither the page, nor the villages it skips to, nor
 * the row in Settings that opens it. It is fetched when it is opened, so the game starts no slower for it.
 */
export const playtestPage = (IS_DEV_BUILD ? { playtest: { room: 'whole', Page: whenAsked() } } : {}) as PlaytestPage

function whenAsked() {
  const Page = lazy(async () => ({ default: (await import('./PlaytestPanel')).PlaytestPanel }))
  return (props: PageProps<'playtest'>) => <Suspense fallback={null}><Page {...props} /></Suspense>
}
