import type { PageProps } from '@/components/page-props'
import { putOnShelf, shelfHolds, village } from '@ld/little-fixing-core'
import { PutUp } from '@/features/showing/PutUp'
import { forTheShelf } from '@/features/showing/words'

/** The shelf in your room: six things you have made, and nothing is used up by being on it. */
export function HomeShelfPanel({ shown: { save }, style, play }: PageProps<'home-shelf'>) {
  return (
    <PutUp
      title="Your shelf"
      places={Array.from({ length: shelfHolds(save) }, (_, place) => save.homeShelf[place] ?? null)}
      things={forTheShelf(save)}
      about="They’re only for looking at. Nothing gets used up."
      look="shelf"
      style={style}
      onPut={(place, key) => play.act(before => ({ save: putOnShelf(village, before, place, key), says: [] }), true)}
      onClose={play.closePage}
    />
  )
}
