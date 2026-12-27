import type { Who } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { ArtPoint, ArtSize } from '../BigDayPicture'
import type { BigDayPageProps } from '../page-props'
import type { LampLook } from '@/world/art/big-days/longest-night/lamp'
import type { TreePlan } from '@/world/art/big-days/longest-night/tree'
import { bigDayWords, longestNightGame as game, haveToldYou, isDone, setUps, stillToHear, village, whereIs } from '@ld/little-fixing-core'
import { useCallback, useMemo, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { createHill } from '@/world/art/big-days/longest-night/hill'
import { createTree, planTree, whoseLampIsAt } from '@/world/art/big-days/longest-night/tree'
import { BigDayPicture } from '../BigDayPicture'
import { stepThrough } from '../step-through'
import { useKeptFocus } from '../use-kept-focus'
import { useSprings } from '../use-springs'
import { beginning, comeBack, count, ending, goneHome, hillWords, lampWords, longestWith, notYet, onTheTop, theirWords, TITLE, treeWords, TURNED_ROUND } from './words'

const ID = 'longest-night'
const { NEIGHBOURS, ROWS } = game
const { host } = setUps[ID]!
/** Mrs Lall and Mr Cole have a space in them, and an id cannot. */
const lampId = (who: Who) => `lamp-${who.replace(' ', '-')}`
/** How far up from the top of the tree you are holding it. */
const HELD = 15
/** Seconds from one of the last lamps coming on to the next. */
const ONE_BY_ONE = 0.13

/** Holding what goes on the top, it is on, going round the lamps, and then how it ends, a line at a time. */
type Stage = 'top' | 'topped' | 'lamps' | number

/**
 * The Longest Night, which is not a game. You put something on the top of the tree, and light the first lamp. The rest of
 * them come on by themselves as you go round the village and hear what everybody has to say to you, and in here you can hear
 * any of it again. When you have had enough, or have heard them all, it ends: on the hill, or under the tree.
 */
export function LongestNightPage({ save, brought, style, isCalm, soFar, done, leave }: BigDayPageProps) {
  const told = haveToldYou(save, ID)
  const out = useMemo(() => stillToHear(village, save), [save])
  const [stage, setStage] = useState<Stage>(() => told.includes(host) ? 'lamps' : 'top')
  const [looked, setLooked] = useState<Who | null>(null)
  const [picked, setPicked] = useState<string>(() => out.length > 0 ? 'round' : 'finish')
  const [saying, setSaying] = useState(() => stage === 'top' ? beginning(brought !== null) : comeBack(out.length))
  useKeptFocus()

  const isYours = brought !== null
  const isEnding = typeof stage === 'number'
  const went = useMemo(() => game.howItEnds(village, save), [save])
  const last = useMemo(() => ending(went === 'lit', game.thingsGoing(village, save)), [went, save])
  /** Where you are for this line of it. The first is by the tree, and the light only starts to go round for the last. */
  const isOnTheHill = went === 'lit' && isEnding && stage > 0
  const isGoingRound = isOnTheHill && stage >= 2

  const heard = useCallback((who: Who) => theirWords(who, bigDayWords[ID]!.toYou!.says(village, save, who)!), [save])
  const lookOf = useCallback((who: Who): LampLook => told.includes(who) ? 'lit' : out.includes(who) || who === host ? 'dark' : 'nobody', [told, out])
  const longest = useMemo(() => longestWith(NEIGHBOURS.map(heard)), [heard])
  const { at: { drop } } = useSprings({ drop: stage === 'top' ? HELD : 0 }, isCalm)

  function putItOn() {
    setStage('topped')
    setSaying(onTheTop(isYours))
    haptics.tick('medium')
    sound.play('longest-top')
  }
  function lightTheFirst() {
    soFar({ went: 'early', told: host, about: bigDayWords[ID]!.toYou!.about(village, save, host) })
    setStage('lamps')
    setLooked(host)
    setPicked('round')
    setSaying(heard(host))
    haptics.tick('medium')
    sound.play('longest-lamp')
  }
  /** Every lamp has a note of its own, lit or not. */
  function look(who: Who) {
    const [state, place] = [lookOf(who), whereIs(village, save, who)]
    setLooked(who)
    setSaying(state === 'lit' ? heard(who) : state === 'nobody' ? TURNED_ROUND : place ? notYet(who, place.room) : goneHome(who))
    haptics.tick('light')
    sound.play(`longest-note-${(9 - Math.floor(NEIGHBOURS.indexOf(who) / 2)) as 0}`)
  }
  function goOn(line: number) {
    if (line >= last.length)
      return done({ went })
    setStage(line)
    setLooked(null)
    setSaying(last[line]!)
    haptics.tick(line === 0 ? 'medium' : 'light')
    if (line === 0) {
      soFar({ went }, { isOver: true })
      sound.play('longest-rest')
    }
    else if (went === 'lit' && line < 3) {
      sound.play(line === 1 ? 'longest-hill' : 'longest-light')
    }
  }
  const goAway = () => isEnding ? done({ went }) : leave()

  const isLamps = stage === 'lamps'
  /** The buttons at the bottom are the last row, so down always gets there. */
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!isLamps)
      return
    const way = stepThrough([...ROWS.map(row => row.map(lampId)), out.length > 0 ? ['finish', 'round'] : ['finish']], picked, event.key)
    if (!way)
      return
    event.preventDefault()
    setPicked(way)
    document.getElementById(`lf-way-${way}`)?.focus()
    const who = NEIGHBOURS.find(one => lampId(one) === way)
    if (who)
      look(who)
    else
      haptics.tick('light')
  }
  const wayTo = (id: string) => ({ 'id': `lf-way-${id}`, 'data-main': picked === id || undefined, 'data-picked': picked === id || undefined })

  const tree = useRef<{ plan: TreePlan, paint: ReturnType<typeof createTree> } | null>(null)
  const hill = useRef<{ width: number, height: number, paint: ReturnType<typeof createHill> } | null>(null)
  /** When each part of the end of it began, by the picture’s own clock. */
  const began = useRef<{ rest?: number, hill?: number, round?: number }>({})
  const mended = useMemo(() => game.thingsGoing(village, save), [save])

  const paint = useCallback((brush: CanvasRenderingContext2D, size: ArtSize, seconds: number) => {
    const { current: from } = began
    if (isOnTheHill) {
      from.hill ??= seconds
      if (isGoingRound)
        from.round ??= seconds
      if (hill.current?.width !== size.width || hill.current.height !== size.height)
        hill.current = { ...size, paint: createHill(size.width, size.height, { who: NEIGHBOURS.filter(who => lookOf(who) !== 'nobody'), mended, isLit: true }) }
      return hill.current!.paint(brush, { looked: from.hill, round: from.round ?? null }, seconds, isCalm)
    }
    if (tree.current?.plan.width !== size.width || tree.current.plan.height !== size.height) {
      const plan = planTree(size.width, size.height)
      tree.current = { plan, paint: createTree(plan, { hasLight: isDone(village, save, 'lens-gear'), hasWindow: went === 'up-there' }) }
    }
    if (isEnding)
      from.rest ??= seconds
    // The last of them come on one by one, from the bottom.
    const dark = NEIGHBOURS.filter(who => lookOf(who) !== 'lit').reverse()
    const on = !isEnding ? 0 : isCalm || stage > 0 ? dark.length : Math.floor((seconds - from.rest!) / ONE_BY_ONE)
    const lamps = Object.fromEntries(NEIGHBOURS.map((who) => {
      const now = lookOf(who)
      return [who, dark.indexOf(who) < on ? now === 'nobody' ? 'somebody' : 'lit' : now]
    }))
    tree.current!.paint(brush, { lamps, picked: looked, top: isYours ? 'star' : 'lobster', drop }, seconds, isCalm)
  }, [save, stage, isEnding, isOnTheHill, isGoingRound, lookOf, mended, went, looked, isYours, drop, isCalm])

  function point(where: ArtPoint, { width, height }: ArtSize) {
    const who = whoseLampIsAt(planTree(width, height), where)
    if (who)
      look(who)
  }

  const top = stage === 'top' ? null : isYours ? 'star' : 'lobster'
  const button = (words: string, go: () => void) => <button type="button" data-haptics="none" className="btn btn-primary flex-1" onClick={go}>{words}</button>
  return (
    <MatPage
      title={TITLE}
      picture={(
        <BigDayPicture
          label={isOnTheHill ? hillWords(isGoingRound) : treeWords(top, isEnding ? NEIGHBOURS : NEIGHBOURS.filter(who => told.includes(who)))}
          paint={paint}
          isMoving={!isCalm}
          isShow={isOnTheHill}
          onLeave={goAway}
          onPoint={isLamps ? point : undefined}
        >
          {isLamps && (
            <div className="sr-only">
              {NEIGHBOURS.map(who => <button key={who} type="button" {...wayTo(lampId(who))} onClick={() => look(who)}>{lampWords(who, lookOf(who))}</button>)}
            </div>
          )}
        </BigDayPicture>
      )}
      saying={saying}
      longest={longest}
      style={style}
      isCalm={isCalm}
      onClose={goAway}
      onKeyDown={onKeyDown}
      foot={foot()}
    >
      {/* Its room is there before it is, so that the tree is the same size all evening. */}
      {!isOnTheHill && <p className={`text-base ${isLamps ? '' : 'invisible'}`}>{count(told.length, out.length)}</p>}
    </MatPage>
  )

  function foot() {
    if (stage === 'top')
      return button('Put it on the top', putItOn)
    if (stage === 'topped')
      return button('Light the first lamp', lightTheFirst)
    if (isEnding)
      return button(stage === last.length - 1 ? 'Stay a bit' : stage === 0 && went === 'lit' ? 'Look round' : 'Go on', () => goOn(stage + 1))
    return (
      <>
        {/* Quieter while there is anybody left to hear, because it is the end of the evening. */}
        <button type="button" {...wayTo('finish')} data-haptics="none" className={`btn ${out.length > 0 ? 'btn-outline' : 'btn-accent'} flex-auto px-1`} onClick={() => goOn(0)}>{went === 'lit' ? 'Up the hill' : 'Light the rest'}</button>
        {out.length > 0 && <button type="button" {...wayTo('round')} className="btn btn-accent flex-auto px-1" onClick={leave}>Go round</button>}
      </>
    )
  }
}
