import type { eggGame } from '@ld/little-fixing-core'
import type { BigDayPageProps } from '../page-props'
import { eggGame as game, halfDone } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Hiding } from './Hiding'
import { Watching } from './Watching'

/**
 * The Egg Hunt. You hide twelve, anywhere there is room for one, and three people have told you where they would look. Then
 * they do look, one after another, and there is nothing at all that you can do about it but watch.
 */
export function EggHuntPage(props: BigDayPageProps) {
  const { save, brought, soFar } = props
  /** Any there were in already when the app was shut, and last year’s, which is still where it was until they have all been past it. */
  const [{ hidden: begun, old }] = useState(() => {
    const bookmark = halfDone(save, 'egg-hunt')?.bookmark
    return bookmark === undefined ? { hidden: [], old: game.stillOut(save) } : game.fromBookmark(brought, bookmark)
  })
  const [hunt, setHunt] = useState<eggGame.Hunt | null>(null)

  function letThemLook(hidden: readonly eggGame.HiddenEgg[]) {
    const next = game.hunt(save, hidden, old)
    soFar(game.howItWent(next), { isOver: true })
    setHunt(next)
  }

  return hunt
    ? <Watching {...props} hunt={hunt} />
    : <Hiding {...props} old={old} begun={begun} letThemLook={letThemLook} />
}
