import { ConfirmDialog, useToast } from '@ld/ui'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { SettingsGroup, SettingsRow } from './SettingsRows'

const HOUR = 60 * 60 * 1000

/**
 * Tools for trying the game out in a playtest build (offline, mock data): move the clock, start a new day, top up
 * the wallet, and start again. The shop itself works in this build with pretend purchases. They talk to the mock through `window`, so nothing here
 * exists in a live build, where the server owns the clock and the wallet.
 */
export function PlaytestTools() {
  const tools = window.__pixelPitchPlaytest
  const client = useQueryClient()
  const toast = useToast()
  const navigate = useNavigate()
  const [status, setStatus] = useState(() => tools?.status())
  const [resetOpen, setResetOpen] = useState(false)
  if (!tools || !status)
    return null

  /** Runs a tool, then has every screen read the club again. */
  const run = (action: () => void, message: string) => {
    action()
    setStatus(tools.status())
    void client.invalidateQueries()
    toast.push(message, 'info')
  }
  const skip = (hours: number, label: string) => run(() => window.__pixelPitchClock?.advance(hours * HOUR), `Skipped ${label} ahead`)
  const ahead = Math.round(status.offsetMs / HOUR)

  return (
    <>
      <SettingsGroup label="Playtest: time">
        <SettingsRow title="Game clock" subtitle={ahead > 0 ? `${ahead >= 48 ? `${Math.round(ahead / 24)} days` : `${ahead}h`} ahead of real time` : 'Real time'} />
        <SettingsRow title="Start the next day" subtitle="New goals, calendar day, free pack and gems" onClick={() => run(tools.nextDay, 'A new day')} />
        <SettingsRow title="Skip ahead 1 hour" subtitle="Shelf, tray and the stadium fill" onClick={() => skip(1, '1h')} />
        <SettingsRow title="Skip ahead 3 hours" subtitle="Plays the next league match" onClick={() => skip(3, '3h')} />
        <SettingsRow title="Skip ahead 8 hours" subtitle="A night away" onClick={() => skip(8, '8h')} />
        <SettingsRow title="Skip ahead 7 days" subtitle="A week of league and Pass progress" onClick={() => skip(24 * 7, '7 days')} />
      </SettingsGroup>

      <SettingsGroup label="Playtest: the ladder">
        <SettingsRow title="Up a league" subtitle="Points back to 0 in the next league" onClick={() => run(() => tools.climb(1), 'Up a league')} />
        <SettingsRow title="Up five leagues" subtitle="From the Park League, the Stadium League" onClick={() => run(() => tools.climb(5), 'Up five leagues')} />
        <SettingsRow title="Down a league" subtitle="For checking a league's names and packs" onClick={() => run(() => tools.climb(-1), 'Down a league')} />
        <SettingsRow title="Fill the bench" subtitle="Signs players until the bench is full, some with stars and copies" onClick={() => run(tools.fillBench, 'Bench filled')} />
        <SettingsRow title="Start a cup now" subtitle="Your level's cup, from today" onClick={() => run(tools.cupNow, 'Cup started')} />
        <SettingsRow title="Draw today's cup tie" subtitle="1–1: it goes to a shoot-out" onClick={() => run(tools.cupDraw, 'Level: penalties')} />
        <SettingsRow title="End the cup day" subtitle="To midnight: a tie left today is played for you" onClick={() => run(tools.endCupDay, 'Past midnight')} />
        <SettingsRow title="End the opening run" subtitle="No more free kick-offs: the match timer starts" onClick={() => run(tools.endOpeningRun, 'Opening run over')} />
        <SettingsRow title="Star up the line-up" subtitle="Every starter a star higher: skills unlock at 3 stars" onClick={() => run(tools.starUp, 'Starters a star higher')} />
      </SettingsGroup>

      {tools.skipToSuper && tools.shiftCrewMates
        ? (
            <SettingsGroup label="Playtest: crews">
              <SettingsRow title="Skip to the Super Computer game" subtitle="Just after this week's result is in (or next week's)" onClick={() => run(tools.skipToSuper!, 'Skipped to the result')} />
              {tools.skipToClash
                ? (
                    <>
                      <SettingsRow title="Skip to the Clash line-ups" subtitle="A minute after the next 18:00 reveal" onClick={() => run(() => tools.skipToClash!('reveal'), 'Skipped to the reveal')} />
                      <SettingsRow title="Skip to the Clash kick-off" subtitle="A minute after the next 20:00 duel" onClick={() => run(() => tools.skipToClash!('kickoff'), 'Skipped to kick-off')} />
                      <SettingsRow title="Skip to Clash full time" subtitle="A minute after Sunday's 20:00 full time" onClick={() => run(() => tools.skipToClash!('full-time'), 'Skipped to full time')} />
                    </>
                  )
                : null}
              <SettingsRow title="Stronger crew-mates" subtitle="Computer crew-mates +5 line-up" onClick={() => run(() => tools.shiftCrewMates!(5), 'Crew-mates +5')} />
              <SettingsRow title="Weaker crew-mates" subtitle="Computer crew-mates −5 line-up" onClick={() => run(() => tools.shiftCrewMates!(-5), 'Crew-mates −5')} />
              {tools.resizeCrew
                ? (
                    <>
                      <SettingsRow title="Bigger crew" subtitle="Three more computer crew-mates" onClick={() => run(() => tools.resizeCrew!(3), 'Three crew-mates joined')} />
                      <SettingsRow title="Smaller crew" subtitle="Three computer crew-mates leave" onClick={() => run(() => tools.resizeCrew!(-3), 'Three crew-mates left')} />
                    </>
                  )
                : null}
            </SettingsGroup>
          )
        : null}

      <SettingsGroup label="Playtest: shop (pretend purchases)">
        <SettingsRow title="Open the shop" subtitle="Buy the Pass, gems, the Licence and the starter offer for nothing" onClick={() => navigate('/shop?from=playtest')} />
        <SettingsRow
          title="League Pass"
          subtitle={status.hasPass ? 'On for this season. Tap to turn off' : 'Off. Tap to turn on without the shop'}
          onClick={() => run(() => window.__pixelPitchClock?.setPass(!status.hasPass), status.hasPass ? 'League Pass off' : 'League Pass on')}
        />
        <SettingsRow title="Gem pack" subtitle="+100 gems" onClick={() => run(() => tools.grant({ gems: 100 }), '+100 gems')} />
        <SettingsRow title="Big gem pack" subtitle="+500 gems" onClick={() => run(() => tools.grant({ gems: 500 }), '+500 gems')} />
        <SettingsRow title="Starter bundle" subtitle="3 Star packs, 5,000 coins and 100 gems" onClick={() => run(() => tools.grant({ starPacks: 3, coins: 5000, gems: 100 }), 'Starter bundle added')} />
      </SettingsGroup>

      <SettingsGroup label="Playtest: top up">
        <SettingsRow title="Refill arcade energy" subtitle="Back to full" onClick={() => run(tools.refillEnergy, 'Energy refilled')} />
        <SettingsRow title="Coins" subtitle="+10,000 coins" onClick={() => run(() => tools.grant({ coins: 10_000 }), '+10,000 coins')} />
        <SettingsRow title="Tokens" subtitle="+450 tokens (one position offer)" onClick={() => run(() => tools.grant({ tokens: 450 }), '+450 tokens')} />
        <SettingsRow title="Packs" subtitle="+5 packs on the shelf" onClick={() => run(() => tools.grant({ packs: 5 }), '+5 packs')} />
        <SettingsRow title="Star pack" subtitle="+1 Star pack" onClick={() => run(() => tools.grant({ starPacks: 1 }), '+1 Star pack')} />
        <SettingsRow title="Finish today's goals" subtitle="Ready to claim" onClick={() => run(tools.finishGoals, 'Goals finished')} />
        <SettingsRow title="Finish the build" subtitle="The stand or building going up is ready" onClick={() => run(tools.finishBuild, 'Build finished')} />
        <SettingsRow title="Restart the quests" subtitle="The quest chain from its first step" onClick={() => run(tools.resetQuests, 'Quests restarted')} />
        <SettingsRow title="Pass XP" subtitle="+500 XP (5 tiers)" onClick={() => run(() => tools.addPassXp(500), '+500 Pass XP')} />
      </SettingsGroup>

      <SettingsGroup label="Playtest: start again">
        <SettingsRow title="Reset the club" subtitle="Deletes it and puts the clock back to real time" onClick={() => setResetOpen(true)} destructive />
      </SettingsGroup>
      <ConfirmDialog
        open={resetOpen}
        title="Reset the club?"
        body="Your playtest club is deleted and you start again at New club. This cannot be undone."
        confirmLabel="Reset"
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          tools.reset()
          setResetOpen(false)
          client.clear()
          navigate('/')
        }}
      />
    </>
  )
}
