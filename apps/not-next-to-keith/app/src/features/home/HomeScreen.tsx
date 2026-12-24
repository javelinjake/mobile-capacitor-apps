import type { ReactNode } from 'react'
import { ARCHIVE_SIZE, introToPlay, isArchive, PEOPLE, weddingsSolved } from '@ld/not-next-to-keith-core'
import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import { FacePicture } from '@/components/faces/Face'
import { CalendarPicture, SettingsIcon } from '@/components/icons'
import { Screen } from '@/components/Screen'
import { untilMidnight } from '@/lib/clock'
import { ARCHIVE, FAMILY, SETTINGS } from '@/lib/places'
import { game, useSave } from '@/lib/save/game'
import { askAboutAds } from '@/lib/services/ads'
import { startPiano } from '@/lib/sounds/sounds'
import { useToday } from '@/lib/use-today'
import { useWedding } from '@/lib/weddings'
import { Logo } from './Logo'
import { ReminderOffer } from './ReminderOffer'
import { WeddingCard } from './WeddingCard'
import { WeekStrip } from './WeekStrip'

function Tile({ to, title, detail, children }: { to: string, title: string, detail: string, children: ReactNode }) {
  return (
    <Link to={to} data-press className="flex min-h-[5.25rem] flex-1 items-center gap-2.5 rounded-[1.25rem] bg-evening px-3">
      {children}
      <span className="min-w-0">
        <span className="block text-[1.1875rem] font-extrabold leading-tight">{title}</span>
        <span className="block text-[0.9375rem] leading-tight">{detail}</span>
      </span>
    </Link>
  )
}

/** One big button for today. Everything else is smaller. */
export function HomeScreen() {
  const save = useSave()
  const navigate = useNavigate()
  const { today, now } = useToday()
  const intro = introToPlay(save)
  const lookedUp = useWedding(intro ?? today)
  const archiveDone = Object.keys(save.solved).filter(isArchive).length
  const hasSolvedOne = weddingsSolved(save) > 0

  useEffect(() => startPiano(), [])

  // Asked here, between weddings, and not before they have finished one.
  useEffect(() => {
    if (hasSolvedOne && !save.noAds)
      void askAboutAds()
  }, [hasSolvedOne, save.noAds])

  return (
    <Screen>
      <main
        className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto overscroll-contain px-[1.125rem] pb-4 text-tablecloth"
        style={{ paddingTop: 'calc(var(--safe-top) + 1.25rem)' }}
      >
        <header className="flex items-start justify-between">
          <Logo />
          <button type="button" className="btn btn-evening btn-circle h-12 w-12 p-0" aria-label="Settings" onClick={() => void navigate(SETTINGS)}><SettingsIcon /></button>
        </header>
        {/* The card's space is kept while the wedding is found, so nothing below it jumps. */}
        <div className="min-h-[21rem]">
          {lookedUp.state === 'found' ? <WeddingCard wedding={lookedUp.wedding} save={save} /> : null}
          {intro
            ? (
                <button type="button" className="btn btn-ghost mt-1 w-full text-base" onClick={() => game.change(current => ({ ...current, skippedIntro: true }))}>
                  I know how this works, skip to today’s
                </button>
              )
            : null}
        </div>
        <WeekStrip save={save} today={today} />
        <nav className="flex gap-3.5" aria-label="More">
          <Tile to={ARCHIVE} title="Archive" detail={`${archiveDone} of ${ARCHIVE_SIZE}`}><CalendarPicture /></Tile>
          <Tile to={FAMILY} title="Family" detail={`${save.met.length} of ${PEOPLE.length}`}><FacePicture person="nan" size={50} /></Tile>
        </nav>
        <p className="text-center text-base font-normal text-mint">{`Next wedding in ${untilMidnight(now)}`}</p>
      </main>
      <ReminderOffer />
    </Screen>
  )
}
