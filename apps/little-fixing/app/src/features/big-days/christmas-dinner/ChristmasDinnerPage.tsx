import type { christmasGame } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { ArtSize } from '../BigDayPicture'
import type { BigDayPageProps } from '../page-props'
import type { PartyPlan } from '@/world/art/big-days/christmas-dinner/party'
import { christmasGame as game, village, yearOf } from '@ld/little-fixing-core'
import { useCallback, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { createParty, planParty } from '@/world/art/big-days/christmas-dinner/party'
import { BigDayPicture } from '../BigDayPicture'
import { stepThrough } from '../step-through'
import { useKeptFocus } from '../use-kept-focus'
import { useSprings } from '../use-springs'
import { Answers } from './Answers'
import { burst, comesIn, CRIES, hint, LIGHTS_OUT, lightsOut, longestOf, offered, partyWords, PULLING, reacts, reads, tally, TITLE } from './words'

type Ending = christmasGame.Ending

const ID = 'christmas-dinner'
const { asBookmark, atTheTable, crackersToday, fromBookmark, groansIn, howItWent, TUGS } = game
/** How far each end comes back, a pull at a time, and once it has gone. */
const PULLED = [0, 3, 6, 11]

/** Seconds from the end of the counter to the middle of the table. Nobody runs with a pudding that is on fire. */
const CARRIED_IN = 2.2

/** Somebody has the other end, it has gone off, they are reading it out, you have answered, and then the pudding, in two goes. */
type Stage = 'pull' | 'bang' | 'joke' | 'heard' | 'lights' | 'pudding'

/**
 * Christmas dinner: five crackers, pulled with five different people, and a joke in each of them that you finish. What you
 * want is the groan. There is no hurry about any of it, nobody can pull a cracker wrong, and there is no wrong answer, only
 * ones that are not as bad as they could be.
 */
export function ChristmasDinnerPage({ save, brought, style, isCalm, soFar, done, leave }: BigDayPageProps) {
  // The save changes as you go, and who is sitting at the table does not.
  const [{ crackers, everybody, begun }] = useState(() => {
    const { isGoing, year, answer } = save.bigDays[ID] ?? {}
    const before = isGoing && year === yearOf(save.day) ? fromBookmark(answer) : []
    return { crackers: crackersToday(village, save), everybody: atTheTable(village, save), begun: before }
  })
  const [said, setSaid] = useState<readonly Ending[]>(begun)
  const isAllDone = begun.length === crackers.length
  const [at, setAt] = useState(isAllDone ? crackers.length - 1 : begun.length)
  const [stage, setStage] = useState<Stage>(isAllDone ? 'heard' : 'pull')
  const [tugs, setTugs] = useState(isAllDone ? TUGS : 0)
  const [picked, setPicked] = useState(0)
  const [hints, setHints] = useState(0)
  const cracker = crackers[at]!
  const [saying, setSaying] = useState(() => isAllDone ? reacts(cracker, begun.at(-1)!) : offered(cracker.who, at))
  const [longest] = useState(() => longestOf(crackers))
  useKeptFocus()

  const isYours = brought !== null
  const isOpen = stage !== 'pull'
  const won = crackers.slice(0, isOpen ? at + 1 : at).map(({ inside }) => inside)
  const how = { went: howItWent(said), place: groansIn(said) }
  const isOver = said.length === crackers.length

  const springs = useSprings({ pull: PULLED[Math.min(tugs, PULLED.length - 1)]!, bang: isOpen ? 1 : 0, hop: 0, sunk: stage === 'heard' && said[at] === 'groan' ? 5 : 0 }, isCalm)

  function tug() {
    const next = tugs + 1
    setTugs(next)
    if (next < TUGS) {
      setSaying(PULLING[Math.min(next, PULLING.length) - 1]!)
      springs.push('pull', 60)
      haptics.tick('light')
      return sound.play(next === 1 ? 'dinner-tug-1' : 'dinner-tug-2')
    }
    setStage('bang')
    setSaying(burst(cracker))
    springs.push('hop', 90)
    haptics.tick('medium')
    sound.play('dinner-bang')
  }
  function read() {
    setStage('joke')
    setPicked(0)
    setHints(0)
    setSaying(reads(cracker))
    haptics.tick('light')
    sound.play('dinner-paper')
  }
  function ask() {
    setHints(hints + 1)
    setSaying(hint(cracker, hints))
    haptics.tick('light')
    sound.play('page')
  }
  function answer(ending: Ending) {
    const now = [...said, ending]
    setSaid(now)
    soFar({ went: 'left', answer: asBookmark(now) })
    setPicked(cracker.endings.indexOf(ending))
    setStage('heard')
    setSaying(reacts(cracker, ending))
    if (ending === 'groan')
      springs.push('hop', 130)
    haptics.tick(ending === 'groan' ? 'medium' : 'light')
    sound.play(ending === 'groan' ? 'dinner-groan' : ending === 'sense' ? 'dinner-hm' : 'dinner-what')
  }
  function goOn() {
    haptics.tick('light')
    if (isOver) {
      setStage('lights')
      setSaying(lightsOut())
      return sound.play('dinner-pudding')
    }
    setAt(at + 1)
    setStage('pull')
    setTugs(0)
    springs.put('pull', 0)
    springs.put('bang', 0)
    setSaying(offered(crackers[at + 1]!.who, at + 1))
    sound.play('page')
  }
  function bringItIn() {
    setStage('pudding')
    setSaying(comesIn())
    haptics.tick('medium')
  }
  const goAway = () => isOver ? done(how) : leave()

  const isJoke = stage === 'joke'
  /** Up and down go through the three answers to Wren, who is the button at the bottom, and round again. */
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!isJoke)
      return
    const rows = [...cracker.endings.map((_, index) => [`answer-${index}`]), ['wren']]
    const way = stepThrough(rows, picked < 0 ? 'wren' : `answer-${picked}`, event.key)
    if (!way)
      return
    event.preventDefault()
    setPicked(way === 'wren' ? -1 : Number(way.slice(7)))
    haptics.tick('light')
    document.getElementById(`lf-way-${way}`)?.focus()
  }

  const party = useRef<{ plan: PartyPlan, paint: ReturnType<typeof createParty> } | null>(null)
  const { pull, bang, hop, sunk } = springs.at
  /** When somebody set off with it, by the picture’s own clock. */
  const setOff = useRef<number | null>(null)
  const isDark = stage === 'lights' || stage === 'pudding'
  const cry = stage === 'heard' ? CRIES[said[at]!] : ''
  const paint = useCallback((brush: CanvasRenderingContext2D, size: ArtSize, seconds: number) => {
    if (party.current?.plan.width !== size.width || party.current.plan.height !== size.height) {
      const plan = planParty(size.width, size.height, crackers.map(({ who }) => who), everybody)
      party.current = { plan, paint: createParty(plan, save) }
    }
    if (stage === 'pudding')
      setOff.current ??= seconds
    const carried = stage !== 'pudding' ? 0 : isCalm ? 1 : Math.min(1, (seconds - setOff.current!) / CARRIED_IN)
    party.current!.paint(brush, {
      at,
      of: crackers.length,
      who: cracker.who,
      cracker: isOpen ? 'gone' : 'held',
      isYours: cracker.isYours,
      pull,
      bang,
      hop: Math.max(0, hop),
      sunk,
      cry,
      won,
      hats: isYours ? 'printed' : 'chips',
      pudding: isDark ? carried : null,
    }, seconds, isCalm)
    // What you have won only changes when one of these does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crackers, everybody, at, cracker, isOpen, pull, bang, hop, sunk, cry, isYours, isDark, stage, isCalm])

  const button = (words: string, go: () => void) => <button type="button" data-haptics="none" className="btn btn-primary flex-1" onClick={go}>{words}</button>
  return (
    <MatPage
      title={TITLE}
      picture={(
        <BigDayPicture
          label={stage === 'lights' ? LIGHTS_OUT : partyWords(everybody, isYours, won, isDark)}
          paint={paint}
          isMoving={isDark && !isCalm}
          onLeave={goAway}
          onPoint={stage === 'pull' ? tug : undefined}
        />
      )}
      saying={saying}
      longest={longest}
      style={style}
      isCalm={isCalm}
      onClose={goAway}
      onKeyDown={onKeyDown}
      foot={foot()}
    >
      <Answers cracker={cracker} said={stage === 'heard' ? said[at]! : null} isAsked={isJoke} picked={picked} tally={isDark ? [] : tally(at, said, won)} onAnswer={answer} />
    </MatPage>
  )

  function foot() {
    switch (stage) {
      case 'pull': return button('Pull', tug)
      case 'bang': return button('Read the joke', read)
      case 'joke': return <button type="button" id="lf-way-wren" data-main={picked < 0 || undefined} data-picked={picked < 0 || undefined} data-haptics="none" className="btn btn-accent flex-1" onClick={ask}>Ask Wren</button>
      case 'heard': return button(isOver ? 'What’s that light?' : 'The next one', goOn)
      case 'lights': return button('Ooh', bringItIn)
      case 'pudding': return button('Have some pudding', () => done(how))
    }
  }
}
