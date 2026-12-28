import type { PageProps } from '@/components/page-props'
import { putInWindow, village, windowHolds } from '@ld/little-fixing-core'
import { PutUp } from '@/features/showing/PutUp'
import { forTheWindow } from '@/features/showing/words'

/** Pat’s window: three different things, and she sells one of each of them a day out of the box you keep for the stall. */
export function PatsWindowPanel({ shown: { save }, style, play }: PageProps<'pats-window'>) {
  return (
    <PutUp
      title="Pat’s window"
      places={Array.from({ length: windowHolds(save) }, (_, place) => save.patsWindow[place] ?? null)}
      things={forTheWindow(save)}
      about="Pat sells one of each a day, out of your box. You get all of the money."
      look="window"
      style={style}
      onPut={(place, key) => play.act(before => ({ save: putInWindow(village, before, place, key), says: [] }), true)}
      onClose={play.closePage}
    />
  )
}
