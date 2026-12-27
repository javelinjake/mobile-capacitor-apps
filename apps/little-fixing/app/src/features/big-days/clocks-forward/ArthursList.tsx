import type { ArtSize } from '../BigDayPicture'
import type { BigDayPageProps } from '../page-props'
import { clocksGame as game, listWords, putOnThisYear } from '@ld/little-fixing-core'
import { useCallback, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { RoomFor } from '@/components/RoomFor'
import { sound } from '@/lib/sound'
import { paintArthurs } from '@/world/art/big-days/clocks-forward/behind'
import { LIST, paintList } from '@/world/art/big-days/clocks-forward/list'
import { BigDayPicture } from '../BigDayPicture'
import { useKeptFocus } from '../use-kept-focus'
import { finishClocks } from './finish'
import { clueWords, countWords, listPicture, LONGEST_ON_LIST, TITLE } from './words'

/** What Arthur has instead of a list: nine spaces, whatever you have found, and one thing at a time that he can remember. */
export function ArthursList(props: BigDayPageProps) {
  const { save, style, isCalm, leave } = props
  const finish = () => finishClocks(props)
  /** How many times he has been asked what else he remembers. */
  const [asked, setAsked] = useState(0)
  const put = putOnThisYear(save)
  const reach: string[] = game.inReach(save)
  const arthurs = game.CLOCKS.map(({ id }) => id as string).filter(id => !reach.includes(id))
  const [hasLeft, hasOneOver] = [game.stillToFind(save, put).length > 0, game.hasOneOver(save, put)]
  const clue = clueWords(save, put, Math.max(0, asked - 1))
  const arthursDoing = arthurs.length > 0 && hasLeft ? listWords.arthurs : ''
  const says = !hasLeft ? hasOneOver ? listWords.oneOver : listWords.found : asked > 0 ? clue! : listWords.lost

  useKeptFocus()

  const paint = useCallback((brush: CanvasRenderingContext2D, { width, height }: ArtSize) => {
    const [x, y] = [Math.floor((width - LIST.width) / 2), Math.max(2, Math.floor((height - LIST.height) / 2))]
    paintArthurs(brush, width, height)
    paintList(brush, x, y, putOnThisYear(save), game.CLOCKS.map(({ id }) => id).filter(id => !game.inReach(save).includes(id)))
  }, [save])

  return (
    <MatPage
      title={TITLE}
      picture={<BigDayPicture label={listPicture(put)} paint={paint} onLeave={leave} />}
      saying={says}
      longest={LONGEST_ON_LIST}
      style={style}
      isCalm={isCalm}
      onClose={leave}
      foot={foot()}
    >
      <RoomFor longest={`${countWords(save, [])} ${listWords.arthurs}`}><p>{`${countWords(save, put)} ${arthursDoing}`.trim()}</p></RoomFor>
      {hasLeft && (
        <button
          type="button"
          className="lf-way justify-center text-center"
          onClick={() => {
            sound.play('clock-tick')
            setAsked(asked + 1)
          }}
        >
          {asked > 0 ? 'And what else?' : 'What can he remember?'}
        </button>
      )}
    </MatPage>
  )

  function foot() {
    if (!hasLeft && !hasOneOver)
      return <button type="button" className="btn btn-primary flex-1" onClick={finish}>That’s all of them</button>
    return (
      <>
        {put.length > 0 && <button type="button" className="btn btn-outline flex-1 px-1" onClick={finish}>That’ll do</button>}
        <button type="button" className="btn btn-primary flex-1 px-1" onClick={leave}>Go and look</button>
      </>
    )
  }
}
