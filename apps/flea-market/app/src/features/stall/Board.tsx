import type { Held, StallView } from '@ld/flea-market-core'
import type { PointerEvent } from 'react'
import type { Drag } from './use-drag'
import { canPair, nameOf, STALL } from '@ld/flea-market-core'
import { ThingPicture } from '@/components/art/ThingPicture'
import { BOX } from '@/components/art/things'

/** What has just happened in one space, for as long as it takes to show it. Kept by the thing’s own number. */
export interface Fresh {
  id: number
  isMade: boolean
  /** Never on your stall before today. */
  isNew: boolean
}

interface BoardProps {
  view: StallView
  picked: number | null
  fresh: Fresh | null
  hasNames: boolean
  drag: Drag
  onTap: (at: number) => void
}

const SPACES = Array.from({ length: STALL.spaces }, (_, at) => at)

/** Five by five. The ones at the end are full of boxes until the hall’s been swept. */
export function Board({ view, picked, fresh, hasNames, drag, onTap }: BoardProps) {
  const { board } = view
  const lifted = drag.from ?? picked
  const chosen = lifted === null ? null : board[lifted] ?? null

  return (
    <div role="group" aria-label="Your stall" className="stall-grid">
      {SPACES.map((at) => {
        if (at >= board.length)
          return <span key={at} className="space space-boxed" role="img" aria-label="Full of boxes"><img src={BOX} alt="" draggable={false} className="h-4/5 w-4/5 opacity-70" /></span>
        const held = board[at] ?? null
        return (
          <Space
            key={at}
            at={at}
            held={held}
            isPicked={at === picked && drag.from === null}
            isLifted={at === drag.from}
            isOver={drag.over?.kind === 'space' && drag.over.at === at && at !== drag.from}
            isMatch={chosen !== null && held !== null && at !== lifted && canPair(chosen, held)}
            fresh={fresh !== null && fresh.id === held?.id ? fresh : null}
            hasNames={hasNames}
            onPress={drag.press}
            onTap={onTap}
          />
        )
      })}
    </div>
  )
}

interface SpaceProps {
  at: number
  held: Held | null
  isPicked: boolean
  /** Its thing is under the player’s finger. */
  isLifted: boolean
  isOver: boolean
  /** The same as the one picked up, so the two of them make something. */
  isMatch: boolean
  fresh: Fresh | null
  hasNames: boolean
  onPress: (at: number, event: PointerEvent) => void
  onTap: (at: number) => void
}

function Space({ at, held, isPicked, isLifted, isOver, isMatch, fresh, hasNames, onPress, onTap }: SpaceProps) {
  const across = at % STALL.across
  const down = Math.floor(at / STALL.across)
  const looks = [
    'space',
    (across + down) % 2 ? 'bg-space-other' : 'bg-space',
    isPicked ? 'space-picked' : '',
    isMatch ? 'space-match' : '',
    isOver ? 'space-over' : '',
  ].join(' ')

  return (
    <button
      type="button"
      data-space={at}
      className={looks}
      aria-label={held ? `${nameOf(held)}${isMatch ? ', matches' : ''}, row ${down + 1}, space ${across + 1}` : `Empty, row ${down + 1}, space ${across + 1}`}
      aria-pressed={held ? isPicked : undefined}
      onPointerDown={held ? event => onPress(at, event) : undefined}
      onClick={() => onTap(at)}
    >
      {held
        ? (
            <span key={held.id} className={`flex h-full w-full flex-col items-center justify-center ${hasNames ? 'py-0.5' : ''} ${fresh ? 'thing-in' : ''} ${isLifted ? 'opacity-0' : ''} ${isPicked ? 'thing-picked' : ''}`}>
              <ThingPicture thing={held} className={hasNames ? 'min-h-0 w-[72%] flex-1 object-contain' : 'h-[92%] w-[92%]'} />
              {hasNames ? <span className="space-name">{nameOf(held)}</span> : null}
            </span>
          )
        : null}
      {fresh?.isMade ? <span aria-hidden="true" className="dust-puff" /> : null}
      {fresh?.isNew ? <span aria-hidden="true" className="new-mark">New</span> : null}
    </button>
  )
}
