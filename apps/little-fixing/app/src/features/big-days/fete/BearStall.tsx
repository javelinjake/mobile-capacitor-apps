import type { Who } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { ArtSize } from '../BigDayPicture'
import type { StallProps } from './FetePage'
import { bearWords, feteGame } from '@ld/little-fixing-core'
import { useCallback, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { createBearPainter, planBear } from '@/world/art/big-days/fete/bear'
import { BigDayPicture } from '../BigDayPicture'
import { stepThrough } from '../step-through'
import { useFrames } from '../use-frames'
import { useKeptFocus } from '../use-kept-focus'
import { useSprings } from '../use-springs'
import { Afterwards } from './Afterwards'
import { bearPicture, clueNote, clueSays, LONGEST_OF_THE_BEAR, NINE_NAMES, said, STALL_NAMES, THATS_IT } from './words'

const { bearFor } = feteGame

const OPEN = 'that-is-it'
const ACROSS = 3
/** It blinks about this often, in seconds, and for this long. */
const [BLINKS, SHUT] = [3.4, 0.14]

/** Name the bear: nine names to try on it, three people who know something, and an envelope. */
export function BearStall({ save, style, isCalm, rosettes, settle, wave, onward, go, leave }: StallProps) {
  const [bear] = useState(() => bearFor(save))
  const [label, setLabel] = useState<string | null>(null)
  const [heard, setHeard] = useState<readonly Who[]>([])
  const [isOpen, setOpen] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  const [saying, setSaying] = useState(() => said(bearWords.asks))
  const [isBlinking, setBlinking] = useState(false)
  const clock = useRef(0)
  const isRight = label === bear.right
  const knows = bear.clues.map(clue => ({ clue, line: clueSays(clue), who: clueSays(clue).who! }))
  useKeptFocus()

  const springs = useSprings({ hop: 0, tilt: 0 }, isCalm)
  useFrames(!isCalm, (seconds) => {
    clock.current += seconds
    const isShut = clock.current % BLINKS > BLINKS - SHUT
    if (isShut !== isBlinking)
      setBlinking(isShut)
  })

  function tryOn(name: string) {
    setLabel(name)
    setPicked(OPEN)
    setSaying(bearWords.tries[name]!)
    haptics.tick('light')
    sound.play('fete-label')
    sound.play('fete-bear')
    if (!isCalm) {
      springs.push('hop', 60)
      springs.push('tilt', bear.names.indexOf(name) % 2 === 0 ? 70 : -70)
    }
  }

  function ask(who: Who) {
    setHeard(heard.includes(who) ? heard : [...heard, who])
    setSaying(said(knows.find(one => one.who === who)!.line))
    haptics.tick('light')
    if (!isCalm)
      springs.push('tilt', knows.findIndex(one => one.who === who) === 0 ? -40 : 40)
  }

  function open() {
    settle(isRight ? 'won' : 'lost')
    setOpen(true)
    setSaying(said(isRight ? bearWords.right : bearWords.wrong))
    haptics.tick('medium')
    sound.play('fete-envelope')
    sound.play(isRight ? 'fete-won' : 'fete-lost')
    if (!isCalm)
      springs.push('hop', isRight ? 130 : 30)
  }

  const rows = [
    ...label ? [[OPEN]] : [],
    ...Array.from({ length: bear.names.length / ACROSS }, (_, row) => bear.names.slice(row * ACROSS, (row + 1) * ACROSS)),
    knows.map(({ who }) => who),
  ]
  /** What A presses: wherever the arrows have come to, or else whatever there is to do next. */
  const main = picked ?? (label ? OPEN : knows.find(({ who }) => !heard.includes(who))?.who ?? bear.names[0]!)

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const way = isOpen ? null : stepThrough(rows, picked, event.key)
    if (!way)
      return
    event.preventDefault()
    setPicked(way)
    haptics.tick('light')
    event.currentTarget.querySelector<HTMLElement>(`[data-way="${way}"]`)?.focus()
  }

  const painter = useRef<{ size: ArtSize, paint: ReturnType<typeof createBearPainter> } | null>(null)
  const { hop, tilt } = springs.at
  const paint = useCallback((brush: CanvasRenderingContext2D, size: ArtSize) => {
    if (painter.current?.size.width !== size.width || painter.current.size.height !== size.height)
      painter.current = { size, paint: createBearPainter(planBear(size.width, size.height), save, knows.map(({ who }) => who)) }
    painter.current!.paint(brush, { label, answer: isOpen ? bear.right : null, isRight, hop: Math.max(0, hop), tilt, isBlinking: isBlinking && !isCalm, heard, rosettes })
    // The save changes as you go, and nothing in the picture is drawn from what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bear, label, isOpen, isRight, hop, tilt, isBlinking, isCalm, heard, rosettes.length, rosettes.hoopla, rosettes.bear])

  const way = (id: string) => ({ 'data-way': id, 'data-main': (!isOpen && main === id) || undefined, 'data-picked': (!isOpen && picked === id) || undefined })
  const also = label ? bearWords.also[bear.alsoPicked[label]!] ?? null : null

  return (
    <MatPage
      title={STALL_NAMES.bear.title}
      picture={(
        <BigDayPicture label={bearPicture(bear, label, isOpen ? bear.right : null, rosettes)} paint={paint} onLeave={leave}>
          {label && !isOpen && (
            <button type="button" className="btn btn-primary absolute bottom-1 left-1/2 -translate-x-1/2 px-3" {...way(OPEN)} onClick={open}>{THATS_IT}</button>
          )}
        </BigDayPicture>
      )}
      saying={saying}
      longest={LONGEST_OF_THE_BEAR}
      style={style}
      isCalm={isCalm}
      onClose={leave}
      onKeyDown={onKeyDown}
      foot={isOpen
        ? <button type="button" className="btn btn-primary flex-1" onClick={go}>{onward}</button>
        : (
            <div role="group" aria-label="People who know something" className="lf-ways lf-ways-three flex-1">
              {knows.map(({ who, clue }) => (
                <button key={who} type="button" className="lf-way lf-knows" {...way(who)} onClick={() => ask(who)}>
                  <span>{who}</span>
                  <span className="text-sm leading-[1rem]">{heard.includes(who) ? clueNote(clue) : 'Ask'}</span>
                </button>
              ))}
            </div>
          )}
    >
      <div className="grid [&>*]:[grid-area:1/1]">
        <div role="group" aria-label={NINE_NAMES} data-arrows className={`lf-ways lf-ways-three ${isOpen ? 'invisible' : ''}`} inert={isOpen || undefined}>
          {bear.names.map(name => (
            <button key={name} type="button" className={`lf-way ${label === name ? 'lf-chosen' : ''}`} aria-pressed={label === name} {...way(name)} onClick={() => tryOn(name)}>{name}</button>
          ))}
        </div>
        {isOpen && <Afterwards lines={[also, wave]} />}
      </div>
    </MatPage>
  )
}
