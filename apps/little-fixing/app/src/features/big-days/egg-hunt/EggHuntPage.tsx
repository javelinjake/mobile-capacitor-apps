import type { eggGame } from '@ld/little-fixing-core'
import type { BigDayPageProps } from '../page-props'
import { eggGame as game } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Hiding } from './Hiding'
import { Watching } from './Watching'

/**
 * The Egg Hunt. You hide twelve, anywhere there is room for one, and three people have told you where they would look. Then
 * they do look, one after another, and there is nothing at all that you can do about it but watch.
 */
export function EggHuntPage(props: BigDayPageProps) {
  const { save } = props
  /** Last year’s, which is still where it was. It is only looked for once, because what is kept changes as you go. */
  const [old] = useState(() => game.stillOut(save))
  const [hunt, setHunt] = useState<eggGame.Hunt | null>(null)

  return hunt
    ? <Watching {...props} hunt={hunt} />
    : <Hiding {...props} old={old} letThemLook={hidden => setHunt(game.hunt(save, hidden, old))} />
}
