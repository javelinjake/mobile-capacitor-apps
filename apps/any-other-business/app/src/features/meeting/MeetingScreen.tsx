import type { Side, Term } from '@ld/any-other-business-core'
import type { Voted } from './use-voting'
import { currentMotion, dotsFor, itemOf, lastMoves, MOTIONS, WELCOME } from '@ld/any-other-business-core'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { BackIcon } from '@/components/icons'
import { Meters } from '@/components/Meters'
import { Screen } from '@/components/Screen'
import { TITLE } from '@/lib/places'
import { useSettings } from '@/lib/save/game'
import { playSound, startRoom } from '@/lib/sounds/sounds'
import { footLine, headingOf, motionInWords } from './meeting-words'
import { MotionCard } from './MotionCard'
import { useCardDrag } from './use-card-drag'
import { VoteButtons } from './VoteButtons'
import { WelcomeHand } from './WelcomeHand'

interface MeetingScreenProps {
  term: Term
  /** The vote still playing out, if there is one. The term has already moved on from it. */
  voted: Voted | null
  onVote: (side: Side, distance?: number) => void
}

/** “up 8” over each meter, from the last vote of this meeting. */
function changesToShow(term: Term) {
  return Object.fromEntries(lastMoves(term).map(({ meter, change }) => [meter, change])) as Term['meters']
}

/** The whole game, really: read, tilt, decide, live with it. */
export function MeetingScreen({ term, voted, onVote }: MeetingScreenProps) {
  const settings = useSettings()
  const navigate = useNavigate()
  const drag = useCardDrag(onVote)
  const [peek, setPeek] = useState<Side>()

  // Once the meeting is over there is no next card, only the last one leaving.
  const isOpen = term.showing === 'motion' && !term.ending
  const motion = currentMotion(MOTIONS, term)
  // While a vote plays out, the top and bottom of the screen still belong to it.
  const count = voted?.count ?? term.count
  const isWelcome = (voted?.motion ?? motion).id === WELCOME
  const side = drag.lean?.side ?? peek
  const hasVotedThisMeeting = voted !== null || itemOf(term.count) > 1

  useEffect(startRoom, [])
  // Whoever’s asking clears their throat, once the last vote is out of the way.
  const speaker = isOpen && !voted ? motion : undefined
  useEffect(() => {
    if (speaker)
      playSound(speaker.regular)
  }, [speaker])

  return (
    <Screen background="bg-chamber-floor" onBack={() => void navigate(TITLE)}>
      <div className="shrink-0" style={{ height: 'calc(var(--safe-top) + 0.625rem)' }} />
      <Meters
        values={term.meters}
        dots={side && isOpen && !voted ? dotsFor(motion[side], term.count) : undefined}
        changes={settings.showChanges && hasVotedThisMeeting ? changesToShow(term) : undefined}
      />
      <header className="mt-2 flex shrink-0 items-center px-2 text-white short:mt-0">
        <button type="button" className="btn btn-ghost btn-square h-12 w-12 shrink-0 p-0" aria-label="Leave the meeting" onClick={() => void navigate(TITLE)}><BackIcon /></button>
        <h1 className="shrink-0 grow whitespace-nowrap text-center text-[clamp(1.0625rem,4.8vw,1.1875rem)] font-bold leading-tight">{headingOf(count)}</h1>
        <span className="w-12" />
      </header>
      <p role="status" className="sr-only">{speaker ? motionInWords(speaker, term) : ''}</p>
      <main className="relative mx-[1.125rem] mb-11 mt-2 min-h-0 flex-1 short:mb-7 short:mt-1">
        <div className="absolute inset-x-0 mx-auto h-full max-h-[27.375rem] w-[92%] max-w-[17.875rem] -rotate-3 rounded-[1.125rem] bg-paper/50" />
        {isOpen
          ? (
              <MotionCard
                key={term.count}
                motion={motion}
                isLargePrint={settings.largePrint}
                distance={drag.distance}
                isHeld={drag.isHeld}
                side={drag.lean?.side}
                stamp={drag.lean?.stamp}
                {...(settings.buttonsOnly || voted ? {} : drag.handlers)}
              />
            )
          : null}
        {voted
          ? <MotionCard key={voted.count} motion={voted.motion} isLargePrint={settings.largePrint} distance={voted.distance} side={voted.side} stamp={1} isGone />
          : null}
        {isWelcome && !drag.isHeld && !voted && !settings.buttonsOnly ? <WelcomeHand /> : null}
      </main>
      <VoteButtons motion={voted?.motion ?? motion} isWelcome={isWelcome} onVote={side => onVote(side)} onPeek={setPeek} />
      <p className="shrink-0 px-[1.125rem] pb-4 pt-3.5 text-center text-base font-semibold leading-snug text-white short:pb-2 short:pt-2">
        {footLine(count, { lean: voted ? undefined : drag.lean, buttonsOnly: settings.buttonsOnly, isWelcome })}
      </p>
    </Screen>
  )
}
