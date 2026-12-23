import type { ScreenId } from '../lib/screen-help'
import { BottomSheet } from '@ld/mobile-ui'
import { useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { HeaderAction } from '@/components/layout/GameChrome'
import { markIntroSeen, setHintsOn, useHintSettings } from '@/hooks/use-hint-settings'
import { SCREEN_HELP, screenAt } from '../lib/screen-help'
import { useClub, useGameConfig } from '../queries/use-game'
import { LeagueHelp } from './league/LeagueHelp'
import { SquadHelp } from './squad/SquadHelp'

/** The longer help for a screen: the league's and the squad's own, from the live numbers, or its few sections. */
export function ScreenHelpBody({ id }: { id: ScreenId }) {
  const { data: game } = useClub()
  const config = useGameConfig()
  if (id === 'league' && game)
    return <LeagueHelp tier={game.club.state.league.tier} config={config} />
  if (id === 'squad')
    return <SquadHelp />
  const help = SCREEN_HELP[id]
  return (
    <div className="flex flex-col gap-3 pb-2">
      <span>{help.short}</span>
      {[...help.more, ...(id === 'cups' ? [{ heading: 'The cups', text: `Each league level has a cup: ${config.cups.levels.map(entry => `the ${entry.name}${entry.weekly ? '' : ' (once)'}`).join(', ')}. Weekly cups start on Monday.` }] : [])].map(section => (
        <section key={section.heading} className="flex flex-col gap-1">
          <h3 className="text-primary">{section.heading}</h3>
          <span>{section.text}</span>
        </section>
      ))}
    </div>
  )
}

/** A screen's help in a sheet. */
export function ScreenHelpSheet({ id, open, onClose }: { id: ScreenId, open: boolean, onClose: () => void }) {
  return (
    <BottomSheet open={open} title={SCREEN_HELP[id].title} onClose={onClose}>
      <ScreenHelpBody id={id} />
    </BottomSheet>
  )
}

/** The "i" in the header: this screen's help. Nothing on a screen without any. */
export function ScreenHelpButton() {
  const { pathname } = useLocation()
  const [search] = useSearchParams()
  const id = screenAt(pathname, search)
  const [open, setOpen] = useState<ScreenId | null>(null)
  if (!id)
    return null
  return (
    <>
      <HeaderAction label={`Help: ${SCREEN_HELP[id].title}`} icon="info" onClick={() => setOpen(id)} />
      {open ? <ScreenHelpSheet id={open} open onClose={() => setOpen(null)} /> : null}
    </>
  )
}

/** A row at the foot of a screen that opens its help, where the header has no room for an "i". */
export function ScreenHelpRow({ id, label }: { id: ScreenId, label: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="btn btn-ghost min-h-11 w-full text-muted" onClick={() => setOpen(true)}>{label}</button>
      <ScreenHelpSheet id={id} open={open} onClose={() => setOpen(false)} />
    </>
  )
}

/**
 * The first visit to each main screen: a short pop-up saying what it is for, with "Got it", "See more" for the longer
 * help, and "Skip all hints". Seen once on this device; never while hints are off, and never over a match or the
 * founding screens (they are not main screens).
 */
export function ScreenIntros() {
  const { pathname } = useLocation()
  const [search] = useSearchParams()
  const { data: game } = useClub()
  const { off, intros } = useHintSettings()
  const [more, setMore] = useState<ScreenId | null>(null)
  const id = screenAt(pathname, search)
  if (!id || !game || off || intros.includes(id))
    return null
  const help = SCREEN_HELP[id]
  const done = () => {
    setMore(null)
    markIntroSeen(id)
  }
  return (
    <BottomSheet open title={help.title} onClose={done}>
      {more === id
        ? (
            <div className="flex flex-col gap-3">
              <ScreenHelpBody id={id} />
              <button type="button" className="btn btn-primary min-h-12" onClick={done}>Got it</button>
            </div>
          )
        : (
            <div className="flex flex-col gap-3" data-testid="screen-intro">
              <span>{help.short}</span>
              <div className="flex gap-2">
                <button type="button" className="btn btn-primary min-h-12 flex-1" onClick={done}>Got it</button>
                <button type="button" className="btn btn-outline min-h-12 flex-1" onClick={() => setMore(id)}>See more</button>
              </div>
              <button type="button" className="btn btn-ghost min-h-11 text-muted" onClick={() => setHintsOn(false)}>Skip all hints</button>
            </div>
          )}
    </BottomSheet>
  )
}
