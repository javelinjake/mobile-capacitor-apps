import type { Bit, Tub } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { PageProps } from '@/components/page-props'
import { afterWinding, beachWound, canSort, comesOutEven, isRight, onTheBelt, woundSaying } from '@ld/little-fixing-core'
import { useCallback, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { BeltPicture } from '@/features/sorting/BeltPicture'
import { leaveIn, stillIn } from '@/features/sorting/halfway'
import { WindingPicture } from '@/features/sorting/WindingPicture'
import { LONGEST, sayingFor, WINDING } from '@/features/sorting/words'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { pixelFor, useBox } from '@/lib/use-box'
import { useCalm } from '@/lib/use-calm'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 420 }

/** The three tubs as they stand, left to right, for whoever has arrows. Up is for having a look. */
const ARROWS: Record<string, Tub | 'turn'> = { ArrowLeft: 'tops', ArrowDown: 'rope', ArrowRight: 'not-plastic', ArrowUp: 'turn' }

/** Ten bits off the beach, into three tubs, and what they make on to a spool. Then another ten, if you have them. */
export function SortingPanel(props: PageProps<'sorting'>) {
  const [round, setRound] = useState(0)
  return <TenBits key={round} {...props} onAgain={() => setRound(round + 1)} />
}

/**
 * Nothing here is timed: the belt waits. A bit in the wrong tub is not taken out again, and it is told what it was, so the
 * next one like it goes in the right one. The tenth starts the winding, and what you have is yours from then on.
 */
function TenBits({ shown: { save }, style, play, onAgain }: PageProps<'sorting'> & { onAgain: () => void }) {
  const isCalm = useCalm()
  const picture = useRef<HTMLDivElement>(null)
  const box = useBox(picture, ORDINARY)
  const pixel = pixelFor(box.width, box.height)
  // Winding them uses them up, and the page still has to say how it went.
  const [ten] = useState<readonly Bit[]>(() => onTheBelt(save))
  const [into, setInto] = useState<readonly Tub[]>(() => stillIn(ten))
  const [isTurned, setTurned] = useState(false)
  const [isWound, setWound] = useState(false)
  const onWound = useCallback(() => setWound(true), [])

  const isSorted = into.length === ten.length
  const right = ten.filter((bit, index) => into[index] !== undefined && isRight(bit, into[index])).length
  const isEven = comesOutEven(right)

  function put(tub: Tub) {
    if (isSorted)
      return
    const after = [...into, tub]
    haptics.tick('light')
    sound.play(isRight(ten[into.length]!, tub) ? 'in-the-tub' : 'in-the-tub-wrong')
    setInto(after)
    setTurned(false)
    leaveIn(ten, after.length < ten.length ? after : [])
    if (after.length === ten.length)
      play.act(before => beachWound(before, after), true)
  }

  function turnOver() {
    if (isSorted)
      return
    haptics.tick()
    sound.play('page')
    setTurned(!isTurned)
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const asked = ARROWS[event.key]
    if (!asked || event.repeat)
      return
    event.preventDefault()
    if (asked === 'turn')
      turnOver()
    else
      put(asked)
  }

  const last = into.length > 0 ? { bit: ten[into.length - 1]!.id, tub: into.at(-1)! } : null
  const saying = !isSorted ? sayingFor({ bit: ten[into.length]!.id, isTurned, last }) : isWound ? woundSaying(right, isEven) : WINDING
  const hasMore = canSort(save)
  const putAway = () => play.act(afterWinding)
  return (
    <MatPage
      title={isSorted ? 'Winding' : 'Sorting'}
      picture={isSorted
        ? <WindingPicture ref={picture} box={box} pixel={pixel} isLumpy={!isEven} isCalm={isCalm} onWound={onWound} />
        : <BeltPicture ref={picture} box={box} pixel={pixel} ten={ten} into={into} isTurned={isTurned} isCalm={isCalm} onTurn={turnOver} onPut={put} />}
      saying={saying}
      longest={LONGEST}
      style={style}
      isCalm={isCalm}
      onClose={isSorted ? putAway : play.closePage}
      onKeyDown={onKeyDown}
      foot={isSorted
        ? (
            <>
              {hasMore ? <button type="button" className="btn btn-outline px-3" onClick={onAgain}>Sort ten more</button> : null}
              <button type="button" className="btn btn-primary flex-1 px-1" onClick={putAway}>Keep it</button>
            </>
          )
        : (
            <>
              <button type="button" className="btn btn-outline px-3" onClick={play.closePage}>Not now</button>
              <button type="button" className="btn btn-primary flex-1 px-1" onClick={turnOver}>{isTurned ? 'Turn it back' : 'Turn it over'}</button>
            </>
          )}
    >
      <Sorted ten={ten} into={into} />
    </MatPage>
  )
}

/** Ten marks: a tick for each in the right tub, a lump for each that was not, and a space for those still to come. */
function Sorted({ ten, into }: { ten: readonly Bit[], into: readonly Tub[] }) {
  const right = ten.filter((bit, index) => into[index] !== undefined && isRight(bit, into[index])).length
  return (
    <div className="lf-sorted" role="img" aria-label={`${into.length} of ten sorted, and ${right} of them in the right tub`}>
      {ten.map((bit, index) => <i key={`${bit.id} ${String(index)}`} data-mark={into[index] === undefined ? undefined : isRight(bit, into[index]) ? 'right' : 'lump'} />)}
    </div>
  )
}
