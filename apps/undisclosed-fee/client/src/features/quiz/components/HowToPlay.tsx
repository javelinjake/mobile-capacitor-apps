import type { IntroStep } from '@ld/mobile-ui'
import { IntroSteps } from '@ld/mobile-ui'
import { aRole, formatFee } from '@ld/undisclosed-fee-core'
import { Fee } from '../../../components/game/Fee'
import { WindowHeader } from '../../../components/game/WindowHeader'
import { edition, gameConfig } from '../../../config/client'

/**
 * The whole game in four cards. Every number is the config's, so the cards cannot fall out of step with the rules,
 * and who can be an answer is the edition's.
 */
function steps(): IntroStep[] {
  const config = gameConfig()
  const dearest = config.bands[0]!
  const cheapest = config.bands.at(-1)!
  const { roles } = edition()
  // "a player or a manager"; with more roles, "a driver, a team boss, a team or a circuit".
  const kinds = roles.map(role => aRole(roles, role.id))
  const asked = kinds.length > 2 ? `${kinds.slice(0, -1).join(', ')} or ${kinds.at(-1)}` : kinds.join(' or ')
  return [
    {
      id: 'five',
      title: `${config.questionsPerDay} questions a day`,
      body: (
        <>
          <p>{`Each one asks for ${asked}. There are lots of right answers, and any of them counts.`}</p>
          <p>{`You get ${config.answerSeconds} seconds a question. Type a name and pick it from the list.`}</p>
        </>
      ),
    },
    {
      id: 'cheap',
      title: 'Rare is cheap',
      body: (
        <>
          <p>{`The answer everyone gives costs ${formatFee(dearest.fee)}. One that nobody thinks of is a ${cheapest.label.toLowerCase()}.`}</p>
          <ul aria-label="What an answer costs" className="flex flex-col gap-1">
            {config.bands.map(band => (
              <li key={band.id} className="flex items-baseline justify-between bg-base-200 px-3 py-1.5">
                <span className="ld-label text-base">{band.label}</span>
                <Fee fee={band.fee} band={band.id} className="text-2xl" />
              </li>
            ))}
          </ul>
        </>
      ),
    },
    {
      id: 'one-go',
      title: 'One go',
      body: (
        <>
          <p>{`A wrong answer, or no answer in time, is a ${config.panicLabel.toLowerCase()}: ${formatFee(config.panicFee)}, more than any right answer.`}</p>
          <p>You cannot change an answer or try again. The clock starts when the question appears, and keeps running if you leave.</p>
          <p>{`Stuck? Skip, and the intern signs nobody: still ${formatFee(config.panicFee)}.`}</p>
        </>
      ),
    },
    {
      id: 'win',
      title: 'Lowest spend wins',
      body: (
        <>
          <p>{`Your ${config.questionsPerDay} fees add up to your spend for the day. The lowest tops your league, today and over the week.`}</p>
          <p>Once you have played, you see what your mates signed.</p>
        </>
      ),
    },
  ]
}

/**
 * How the game works, before a player's first question and from Settings. Nothing is asked of the server while it is
 * up: the first question's clock starts when `onDone` runs, not behind the cards.
 */
export function HowToPlay({ doneLabel, onDone, onBack }: { doneLabel: string, onDone: () => void, onBack?: () => void }) {
  return (
    <>
      {/* Before a first game it is the way in, not somewhere to leave: Home only when opened from Settings. */}
      <WindowHeader title="How to play" onBack={onBack} home={Boolean(onBack)} />
      <IntroSteps label="How to play" steps={steps()} doneLabel={doneLabel} onDone={onDone} />
    </>
  )
}
