import type { KeyboardEvent } from 'react'
import type { PageProps } from '@/components/page-props'
import { createDice, lineCovered, oneLine, smallThing, smallWords } from '@ld/little-fixing-core'
import { useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { PatchPicture } from '@/features/small-things/PatchPicture'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { useBox } from '@/lib/use-box'
import { useCalm } from '@/lib/use-calm'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 420 }
const ARROWS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

const { lineWords, oneLines } = smallWords

/** Grit, paint or peas: all of a patch, in one line that never goes over itself. Nothing is timed, and it can always be done. */
export function OneLinePanel({ shown: { save }, page, style, play }: PageProps<'one-line'>) {
  const isCalm = useCalm()
  const picture = useRef<HTMLDivElement>(null)
  const box = useBox(picture, ORDINARY)
  const words = oneLines[page.thing]!
  const [patch] = useState(() => {
    const thing = smallThing(page.thing)
    const { size, cells } = thing?.kind === 'line' ? thing : { size: 2, cells: 3 }
    return oneLine.makePatch(createDice(save, page.thing), size, cells)
  })
  const [line, setLine] = useState<readonly oneLine.Square[]>(() => patch.way.slice(0, 1))
  const [hasBegun, setBegun] = useState(false)
  const isCovered = oneLine.isCovered(patch, line)
  const finish = () => play.act(lineCovered)

  function drawn(next: readonly oneLine.Square[]) {
    if (next === line || isCovered)
      return
    haptics.tick('light')
    sound.play(oneLine.isCovered(patch, next) ? 'stamp' : next.length > line.length ? 'block-down' : 'block-off')
    setBegun(true)
    setLine(next)
  }
  const press = (square: oneLine.Square) => drawn(oneLine.drawTo(patch, line, square))

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const way = ARROWS[event.key]
    if (!way)
      return
    event.preventDefault()
    const { x, y } = line.at(-1)!
    const to = { x: x + way[0], y: y + way[1] }
    // An arrow goes back only the way you came, so that leaning on one never undoes the lot.
    if (!line.some(one => oneLine.isSame(one, to)) || oneLine.isSame(line.at(-2) ?? to, to))
      press(to)
  }

  const left = patch.way.length - line.length
  const saying = isCovered ? lineWords.covered : oneLine.isStuckOn(patch, line) ? lineWords.stuck : hasBegun ? lineWords.left(left) : words.about
  return (
    <MatPage
      title={words.title}
      picture={<PatchPicture ref={picture} patch={patch} line={line} look={page.thing} names={words} box={box} onPress={press} />}
      saying={saying}
      longest={[words.about, lineWords.stuck]}
      style={style}
      isCalm={isCalm}
      onClose={isCovered ? finish : play.closePage}
      onKeyDown={onKeyDown}
      foot={isCovered
        ? <button type="button" className="btn btn-primary flex-1 px-1" onClick={finish}>That’s it done</button>
        : (
            <>
              <button type="button" className="btn btn-outline px-3" onClick={play.closePage}>Not now</button>
              <button type="button" className="btn btn-primary min-w-0 flex-1 px-1" onClick={() => drawn(oneLine.helpAlong(patch, line))}>{lineWords.help}</button>
            </>
          )}
    >
      <p>{lineWords.how}</p>
    </MatPage>
  )
}
