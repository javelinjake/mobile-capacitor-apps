import type { CSSProperties } from 'react'
import type { AppPage } from '@/game/pages'
import type { Session } from '@/game/session'
import type { Shown } from '@/game/shown'
import type { Shape } from '@/lib/prefs'

export type PageKind = AppPage['kind']
type PageOf = { [Page in AppPage as Page['kind']]: Page }

/** What every page over the village is given. */
export interface PageProps<Kind extends PageKind = PageKind> {
  /** Which one, and what it is about. */
  page: PageOf[Kind]
  /** What is on screen, with the save in it. */
  shown: Shown
  /** Which way up the phone is. */
  shape: Shape
  /** Where the page goes. Hand it to `Panel`. */
  style: CSSProperties
  /** Everything a page can do to the game. */
  play: Pick<Session, 'act' | 'begin' | 'closePage' | 'open' | 'follow' | 'goToBed' | 'catchTram' | 'catchRailcar' | 'stall'>
}

/**
 * How much of the screen a page takes. `screen`: the handheld's little screen, or the middle between the thumbs.
 * `side`: the little screen, or the right half with the village still in sight. `whole`: all of it, buttons and all.
 */
export type PageRoom = 'screen' | 'side' | 'whole'
