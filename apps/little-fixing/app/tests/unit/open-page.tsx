import type { ReactNode } from 'react'
import type { PageProps } from '@/components/page-props'
import type { Session } from '@/game/session'
import type { Shape } from '@/lib/prefs'
import { useShown } from '@/game/game'
import { PAGES } from '@/pages/panels'

/** The page on top in this game, with nothing round it. */
export function OpenPage({ session, shape }: { session: Session, shape: Shape }) {
  const shown = useShown(session)
  const { page } = shown
  if (!page)
    return null
  const { Page } = PAGES[page.kind] as { Page: (props: PageProps) => ReactNode }
  return <Page page={page} shown={shown} shape={shape} style={{}} play={session} />
}
